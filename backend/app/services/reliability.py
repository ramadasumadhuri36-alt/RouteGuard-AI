"""
Deterministic, transparent Route Safety Scoring & Smart Route Ranking Engine.

IMPORTANT HONESTY NOTE:
This scoring engine evaluates ONLY:
  1. Real OpenStreetMap road geometry returned by OSRM.
  2. Active, non-duplicate road closure, construction, and community reports
     stored in SQLite (clearly distinguishing simulated demo records from
     community-reported and community-confirmed reports).

It does NOT fabricate live traffic congestion, speed cameras, or official DOT
verification feeds, and NEVER claims that any road is "completely safe".
"""

import math
from datetime import datetime, timezone
from typing import Literal

from app.schemas import (
    AnalyzedRoute,
    MatchedReport,
    RankingBreakdown,
    ReportOut,
    ReportType,
    ScoringFactor,
)
from app.services.routing import RawRoute
from app.services.scoring_config import DEFAULT_SCORING_CONFIG, ScoringConfig


EARTH_RADIUS_M = 6_371_000.0


def _point_to_segment_distance_m(
    plat: float,
    plng: float,
    alat: float,
    alng: float,
    blat: float,
    blng: float,
) -> float:
    """Local equirectangular distance (m) from point P to segment A-B."""
    ref_lat_rad = math.radians((alat + blat + plat) / 3.0)
    cos_lat = math.cos(ref_lat_rad)

    px = math.radians(plng) * cos_lat * EARTH_RADIUS_M
    py = math.radians(plat) * EARTH_RADIUS_M
    ax = math.radians(alng) * cos_lat * EARTH_RADIUS_M
    ay = math.radians(alat) * EARTH_RADIUS_M
    bx = math.radians(blng) * cos_lat * EARTH_RADIUS_M
    by = math.radians(blat) * EARTH_RADIUS_M

    dx = bx - ax
    dy = by - ay
    seg_len_sq = dx * dx + dy * dy
    if seg_len_sq == 0.0:
        return math.hypot(px - ax, py - ay)

    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / seg_len_sq))
    proj_x = ax + t * dx
    proj_y = ay + t * dy
    return math.hypot(px - proj_x, py - proj_y)


def min_distance_to_polyline_m(lat: float, lng: float, geometry: list[list[float]]) -> float:
    """Compute minimum distance (m) from a coordinate to a [[lat, lng], ...] route."""
    if not geometry:
        return float("inf")
    if len(geometry) == 1:
        return _point_to_segment_distance_m(
            lat, lng, geometry[0][0], geometry[0][1], geometry[0][0], geometry[0][1]
        )

    best = float("inf")
    for idx in range(len(geometry) - 1):
        a = geometry[idx]
        b = geometry[idx + 1]
        d = _point_to_segment_distance_m(lat, lng, a[0], a[1], b[0], b[1])
        if d < best:
            best = d
    return best


def _confirmation_multiplier(
    confirmations: int, config: ScoringConfig = DEFAULT_SCORING_CONFIG
) -> float:
    extra = max(0, confirmations - 1)
    return 1.0 + min(extra * config.confirmation_bonus_per_extra, config.confirmation_max_multiplier - 1.0)


def _freshness_multiplier(
    timestamp_iso: str | None, config: ScoringConfig = DEFAULT_SCORING_CONFIG
) -> tuple[float, str, str]:
    """Return (multiplier, tier_label, human_note)."""
    if not timestamp_iso:
        return config.freshness_unknown_multiplier, "unknown", "unknown age"
    try:
        dt = datetime.fromisoformat(timestamp_iso.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        age_hours = max(0.0, (datetime.now(timezone.utc) - dt).total_seconds() / 3600.0)
    except ValueError:
        return config.freshness_unknown_multiplier, "unknown", "unknown age"

    for tier in config.freshness_tiers:
        if age_hours <= tier.max_hours:
            if tier.label == "fresh":
                return tier.multiplier, tier.label, f"fresh ({age_hours:.1f}h old)"
            if age_hours < 24.0:
                return tier.multiplier, tier.label, f"{tier.label} ({age_hours:.0f}h old)"
            return tier.multiplier, tier.label, f"{tier.label} ({age_hours / 24.0:.1f}d old)"

    return (
        config.freshness_fallback_multiplier,
        config.freshness_fallback_label,
        f"{config.freshness_fallback_label} ({age_hours / 24.0:.0f}d old)",
    )


def _source_label(report: ReportOut) -> str:
    if report.is_simulated:
        return "SIMULATED DEMO"
    if report.confirmations >= 3:
        return "COMMUNITY-CONFIRMED (3+)"
    return "COMMUNITY-REPORTED"


def _risk_level(score: float) -> Literal["low", "moderate", "high", "critical"]:
    if score >= 82:
        return "low"
    if score >= 62:
        return "moderate"
    if score >= 40:
        return "high"
    return "critical"


def _confidence_level(matched_count: int, user_count: int) -> Literal["low", "low-moderate", "moderate"]:
    # Honest ceiling: without live traffic or official municipal APIs,
    # confidence can never be claimed as "high".
    if user_count >= 2:
        return "moderate"
    if matched_count >= 1:
        return "low-moderate"
    return "low"


def _freshness_summary_label(avg_fresh_mult: float, has_matches: bool) -> str:
    if not has_matches:
        return "No active hazards on path"
    if avg_fresh_mult >= 0.95:
        return "Fresh (≤6h)"
    if avg_fresh_mult >= 0.85:
        return "Recent (≤24h)"
    if avg_fresh_mult >= 0.72:
        return "Aging (1–3d)"
    return "Older (>3d)"


def _route_label(
    index: int, classifications: list[str], risk: str
) -> str:
    if "recommended" in classifications:
        if "fastest" in classifications and "safest" in classifications:
            return "Recommended (Fastest & Safest)" if index == 0 else f"Recommended Alternative {index + 1}"
        return "Recommended Route"
    if "safest" in classifications:
        return "Safest Available Route"
    if "fastest" in classifications:
        return "Fastest Route"
    if risk in ("high", "critical"):
        return f"Alternative {index + 1} (High Disruption)"
    return f"Alternative {index + 1}"


def analyze_routes(
    raw_routes: list[RawRoute],
    active_reports: list[ReportOut],
    config: ScoringConfig = DEFAULT_SCORING_CONFIG,
) -> list[AnalyzedRoute]:
    """Score, classify, and rank OSRM route alternatives transparently."""
    # Defensive duplicate guard: never penalize twice for flagged duplicates
    canonical_reports = [r for r in active_reports if r.status == "active" and not r.is_duplicate]

    analyzed: list[AnalyzedRoute] = []
    freshness_by_route: dict[str, float] = {}

    for idx, raw in enumerate(raw_routes):
        score = 100.0
        factors: list[ScoringFactor] = [
            ScoringFactor(
                code="baseline_osm",
                label="Baseline OSM Geometry",
                delta=0.0,
                impact_zone="baseline",
                is_simulated=False,
                explanation=(
                    f"Starts at 100 baseline points using real OpenStreetMap road geometry "
                    f"({raw.distance_meters / 1000:.2f} km, est. {raw.duration_seconds / 60:.0f} min free-flow OSRM duration)."
                ),
            )
        ]
        matched: list[MatchedReport] = []
        simulated_hits = 0
        user_hits = 0
        freshness_multipliers: list[float] = []
        hazard_categories_set: set[ReportType] = set()

        for report in canonical_reports:
            dist = min_distance_to_polyline_m(
                report.latitude, report.longitude, raw.geometry_lat_lng
            )
            direct_threshold = float(report.radius_meters)
            nearby_threshold = max(
                config.nearby_buffer_meters, direct_threshold * config.nearby_radius_factor
            )

            if dist > nearby_threshold:
                continue

            base_penalty = config.base_penalty_matrix.get(report.report_type, {}).get(
                report.severity, 8.0
            )
            conf_mult = _confirmation_multiplier(report.confirmations, config)
            fresh_mult, _tier_label, fresh_note = _freshness_multiplier(
                report.updated_at or report.created_at, config
            )
            freshness_multipliers.append(fresh_mult)
            hazard_categories_set.add(report.report_type)

            if dist <= direct_threshold:
                zone: Literal["direct", "nearby"] = "direct"
                penalty = round(base_penalty * conf_mult * fresh_mult, 1)
                zone_note = (
                    f"directly intersects route (~{round(dist)} m from path, impact radius {report.radius_meters} m)"
                )
            else:
                zone = "nearby"
                penalty = round(
                    base_penalty * conf_mult * fresh_mult * config.nearby_penalty_multiplier, 1
                )
                zone_note = (
                    f"passes nearby (~{round(dist)} m from path; reduced caution penalty applied)"
                )

            score -= penalty
            if report.is_simulated:
                simulated_hits += 1
            else:
                user_hits += 1

            matched.append(
                MatchedReport(
                    report=report,
                    distance_meters=round(dist, 1),
                    impact_zone=zone,
                    penalty_applied=penalty,
                )
            )
            source_tag = _source_label(report)
            factors.append(
                ScoringFactor(
                    code=f"report_{report.id}",
                    label=report.title,
                    delta=-penalty,
                    distance_meters=round(dist, 1),
                    impact_zone=zone,
                    report_id=report.id,
                    report_type=report.report_type,
                    severity=report.severity,
                    is_simulated=report.is_simulated,
                    explanation=(
                        f"[{source_tag}] {report.severity.title()} {report.report_type} "
                        f"{zone_note}. {report.confirmations} confirmation(s) (×{conf_mult:.2f}), "
                        f"data freshness: {fresh_note} (×{fresh_mult:.2f})."
                    ),
                )
            )

        # Always append an explicit honesty factor noting missing live traffic feeds.
        factors.append(
            ScoringFactor(
                code="no_live_traffic",
                label="Live Traffic & Municipal Feeds Not Connected",
                delta=0.0,
                impact_zone="data_limitation",
                is_simulated=False,
                explanation=(
                    "No fabricated traffic data is added. OSRM duration reflects baseline road speeds, "
                    "not real-time congestion, signals, weather, or official DOT closures."
                ),
            )
        )

        # Compute positive factors transparently explaining what kept the score stronger
        positive_factors: list[str] = []
        direct_closures = sum(
            1 for m in matched if m.impact_zone == "direct" and m.report.report_type == "closure"
        )
        direct_floods = sum(
            1 for m in matched if m.impact_zone == "direct" and m.report.report_type == "flooding"
        )
        direct_accidents = sum(
            1 for m in matched if m.impact_zone == "direct" and m.report.report_type == "accident"
        )
        if direct_closures == 0:
            positive_factors.append("No direct road closure reports intersect this corridor")
        if direct_floods == 0:
            positive_factors.append("No direct flooding reports along this corridor")
        if direct_accidents == 0:
            positive_factors.append("No active accident reports directly on this path")
        if len(matched) == 0:
            positive_factors.append("Clean against current SQLite hazard records (not a live safety guarantee)")
        elif all(m.impact_zone == "nearby" for m in matched):
            positive_factors.append("All nearby alerts stay outside direct road-impact radii")

        matched.sort(key=lambda m: (-m.penalty_applied, m.distance_meters))
        final_score = round(max(0.0, min(100.0, score)), 1)
        risk = _risk_level(final_score)
        confidence = _confidence_level(len(matched), user_hits)

        if freshness_multipliers:
            avg_fresh = sum(freshness_multipliers) / len(freshness_multipliers)
            fresh_score = round(avg_fresh * 100.0, 1)
            fresh_label = _freshness_summary_label(avg_fresh, True)
        else:
            # Neutral score when no hazard report intersects the corridor
            fresh_score = 75.0
            fresh_label = _freshness_summary_label(0.0, False)

        route_id = f"route-{idx + 1}"
        freshness_by_route[route_id] = fresh_score

        # Honest limitation notice explaining when insufficient data caps reliability
        limit_parts: list[str] = [
            "Live traffic congestion and official municipal DOT feeds are not connected."
        ]
        if user_hits == 0 and simulated_hits == 0:
            limit_parts.append(
                "Zero active reports intersect this corridor — absence of reports does not guarantee the road is completely safe."
            )
        elif user_hits == 0 and simulated_hits > 0:
            limit_parts.append(
                f"All {simulated_hits} flagged alert(s) on this route are SIMULATED DEMO records, not verified live incidents."
            )
        elif user_hits < 2:
            limit_parts.append(
                "Limited community confirmation count reduces statistical confidence."
            )
        insufficient_warning = " ".join(limit_parts)

        if not matched:
            summary_text = (
                "No active non-duplicate hazard reports intersect this corridor based on available data. "
                "Live traffic is not monitored, so this does not guarantee the road is completely safe."
            )
        else:
            direct_count = sum(1 for m in matched if m.impact_zone == "direct")
            nearby_count = len(matched) - direct_count
            parts = []
            if direct_count:
                parts.append(f"{direct_count} direct corridor hit(s)")
            if nearby_count:
                parts.append(f"{nearby_count} nearby alert(s)")
            sim_note = (
                f" Includes {simulated_hits} simulated demo entry(ies)."
                if simulated_hits > 0
                else ""
            )
            summary_text = (
                f"Detected {' and '.join(parts)} across {', '.join(sorted(hazard_categories_set))}, "
                f"yielding a safety score of {final_score}/100 ({risk} risk based on available data).{sim_note}"
            )

        analyzed.append(
            AnalyzedRoute(
                route_id=route_id,
                index=idx,
                label=f"Option {idx + 1}",
                is_recommended=False,
                classifications=[],
                ranking_score=0.0,
                ranking_breakdown=None,
                distance_meters=round(raw.distance_meters, 1),
                duration_seconds=round(raw.duration_seconds, 1),
                summary=raw.summary,
                geometry=raw.geometry_lat_lng,
                steps=raw.steps,
                reliability_score=final_score,
                risk_level=risk,
                confidence_level=confidence,
                explanation_summary=summary_text,
                hazard_categories=sorted(hazard_categories_set),
                positive_factors=positive_factors,
                data_freshness_label=fresh_label,
                data_freshness_score=fresh_score,
                insufficient_data_warning=insufficient_warning,
                factors=factors,
                matched_reports=matched,
                includes_simulated_impacts=simulated_hits > 0,
                simulated_impact_count=simulated_hits,
                user_impact_count=user_hits,
                waypoints_count=raw.waypoints_count,
            )
        )

    # ── Smart Route Ranking & Transparent Classifications ─────────────────────
    min_duration = min(r.duration_seconds for r in analyzed)
    min_distance = min(r.distance_meters for r in analyzed)
    weights = {
        "safety": config.weight_safety,
        "time": config.weight_time,
        "distance": config.weight_distance,
        "freshness": config.weight_freshness,
    }

    for r in analyzed:
        safety_comp = r.reliability_score
        time_comp = (
            100.0 if r.duration_seconds <= 0 else round(min(100.0, (min_duration / r.duration_seconds) * 100.0), 1)
        )
        dist_comp = (
            100.0 if r.distance_meters <= 0 else round(min(100.0, (min_distance / r.distance_meters) * 100.0), 1)
        )
        fresh_comp = freshness_by_route.get(r.route_id, 75.0)
        composite = round(
            weights["safety"] * safety_comp
            + weights["time"] * time_comp
            + weights["distance"] * dist_comp
            + weights["freshness"] * fresh_comp,
            1,
        )
        r.ranking_score = composite
        r.ranking_breakdown = RankingBreakdown(
            safety_component=safety_comp,
            time_component=time_comp,
            distance_component=dist_comp,
            freshness_component=fresh_comp,
            composite_score=composite,
            weights=weights,
            explanation=(
                f"Composite rank = {int(weights['safety']*100)}% safety ({safety_comp:.1f}) + "
                f"{int(weights['time']*100)}% travel time ({time_comp:.1f}) + "
                f"{int(weights['distance']*100)}% distance ({dist_comp:.1f}) + "
                f"{int(weights['freshness']*100)}% data freshness ({fresh_comp:.1f}) = {composite:.1f}/100."
            ),
        )

    fastest = min(analyzed, key=lambda r: (r.duration_seconds, r.distance_meters))
    safest = max(
        analyzed,
        key=lambda r: (
            r.reliability_score,
            -sum(1 for m in r.matched_reports if m.impact_zone == "direct"),
            -r.duration_seconds,
        ),
    )
    recommended = max(
        analyzed,
        key=lambda r: (r.ranking_score, r.reliability_score, -r.duration_seconds),
    )

    for r in analyzed:
        tags: list[Literal["fastest", "safest", "recommended"]] = []
        if r.route_id == recommended.route_id:
            tags.append("recommended")
        if r.route_id == safest.route_id:
            tags.append("safest")
        if r.route_id == fastest.route_id:
            tags.append("fastest")
        r.classifications = tags
        r.is_recommended = r.route_id == recommended.route_id
        r.label = _route_label(r.index, tags, r.risk_level)

    analyzed.sort(key=lambda r: (not r.is_recommended, -r.ranking_score, -r.reliability_score, r.duration_seconds))
    return analyzed
