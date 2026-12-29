"""
Deterministic Duplicate Incident Detection service.

Checks candidate road reports against nearby active non-duplicate reports using:
  1. Geographic proximity (Haversine distance in meters)
  2. Incident category match (report_type)
  3. Reporting time difference (hours)
  4. Simple token overlap on title + road name (Jaccard similarity)

Preserves original reports and their source tags; flagged duplicates are marked
explicitly in SQLite and excluded from route safety score deductions.
"""

from datetime import datetime, timezone
import math
import re
from typing import Iterable

from app.schemas import DuplicateMatch, ReportOut
from app.services.scoring_config import DEFAULT_SCORING_CONFIG, ScoringConfig


EARTH_RADIUS_M = 6_371_000.0
_STOP_WORDS = {"the", "and", "near", "road", "for", "with", "from", "this", "that", "zone", "demo", "entry"}


def haversine_distance_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2.0) ** 2
        + math.cos(p1) * math.cos(p2) * math.sin(d_lng / 2.0) ** 2
    )
    return 2.0 * EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(a)))


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return {w for w in words if len(w) >= 3 and w not in _STOP_WORDS}


def _text_similarity(a_text: str, b_text: str) -> float:
    a_tokens = _tokenize(a_text)
    b_tokens = _tokenize(b_text)
    if not a_tokens or not b_tokens:
        return 0.0
    intersection = len(a_tokens & b_tokens)
    union = len(a_tokens | b_tokens)
    return round(intersection / union, 3) if union else 0.0


def _parse_iso(ts: str | None) -> datetime | None:
    if not ts:
        return None
    try:
        dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
        return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def find_duplicate_candidates(
    *,
    latitude: float,
    longitude: float,
    report_type: str,
    title: str = "",
    road_name: str = "",
    submitted_at: datetime | None = None,
    existing_reports: Iterable[ReportOut],
    config: ScoringConfig = DEFAULT_SCORING_CONFIG,
) -> list[DuplicateMatch]:
    """
    Compare a candidate report against active, non-duplicate existing reports.
    Returns ranked DuplicateMatch entries ordered by highest similarity.
    """
    now = submitted_at or datetime.now(timezone.utc)
    candidate_text = f"{title} {road_name}".strip()
    matches: list[DuplicateMatch] = []

    for existing in existing_reports:
        # Compare only against active canonical (non-duplicate) reports
        if existing.status != "active" or existing.is_duplicate:
            continue

        dist_m = haversine_distance_m(latitude, longitude, existing.latitude, existing.longitude)
        same_category = existing.report_type == report_type

        existing_dt = _parse_iso(existing.updated_at or existing.created_at)
        hours_apart = (
            abs((now - existing_dt).total_seconds()) / 3600.0
            if existing_dt is not None
            else 0.0
        )

        # Must be same category and inside either standard or very-close extended window
        in_standard = (
            same_category
            and dist_m <= config.duplicate_distance_meters
            and hours_apart <= config.duplicate_time_window_hours
        )
        in_extended = (
            same_category
            and dist_m <= config.duplicate_extended_distance_meters
            and hours_apart <= config.duplicate_extended_time_window_hours
        )
        if not (in_standard or in_extended):
            continue

        # Transparent composite similarity score (0.0 – 1.0)
        dist_score = max(0.0, 1.0 - (dist_m / max(config.duplicate_distance_meters, 1.0)))
        time_window = (
            config.duplicate_extended_time_window_hours
            if in_extended and not in_standard
            else config.duplicate_time_window_hours
        )
        time_score = max(0.0, 1.0 - (hours_apart / max(time_window, 1.0)))
        category_score = 1.0 if same_category else 0.0
        text_sim = _text_similarity(candidate_text, f"{existing.title} {existing.road_name}")

        similarity = round(
            min(
                1.0,
                0.45 * dist_score
                + 0.25 * category_score
                + 0.20 * time_score
                + 0.10 * text_sim,
            ),
            2,
        )

        if similarity < config.duplicate_min_similarity:
            continue

        origin_label = "simulated demo" if existing.is_simulated else "community report"
        reason = (
            f"Same category ({report_type}), {round(dist_m)} m from #{existing.id} "
            f"({origin_label}, {hours_apart:.1f}h apart"
            f"{f', {round(text_sim * 100)}% text overlap' if text_sim > 0 else ''})."
        )

        matches.append(
            DuplicateMatch(
                report=existing,
                distance_meters=round(dist_m, 1),
                hours_apart=round(hours_apart, 1),
                category_match=same_category,
                title_similarity=text_sim,
                similarity_score=similarity,
                reason=reason,
            )
        )

    matches.sort(key=lambda m: (-m.similarity_score, m.distance_meters))
    return matches
