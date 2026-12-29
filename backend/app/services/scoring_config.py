"""
Centralized, configurable parameters for RouteGuard AI's transparent
scoring, smart route ranking, and duplicate incident detection engines.

No arbitrary AI-generated values are used — every weight and threshold is
explicitly defined here so it can be audited, tuned, and displayed to users.
"""

from dataclasses import dataclass, field


SCORING_MODEL_VERSION = "deterministic-v1.1"


@dataclass(frozen=True)
class FreshnessTier:
    max_hours: float
    multiplier: float
    label: str


@dataclass(frozen=True)
class ScoringConfig:
    # Base point deductions (0–100 scale) for direct corridor intersections
    base_penalty_matrix: dict[str, dict[str, float]] = field(
        default_factory=lambda: {
            "closure": {"low": 10.0, "medium": 18.0, "high": 28.0, "critical": 38.0},
            "flooding": {"low": 8.0, "medium": 15.0, "high": 24.0, "critical": 32.0},
            "accident": {"low": 7.0, "medium": 13.0, "high": 21.0, "critical": 28.0},
            "construction": {"low": 5.0, "medium": 10.0, "high": 16.0, "critical": 22.0},
            "hazard": {"low": 4.0, "medium": 9.0, "high": 15.0, "critical": 20.0},
            "surface": {"low": 3.0, "medium": 7.0, "high": 12.0, "critical": 16.0},
        }
    )

    # Spatial proximity buffer for "nearby" (reduced caution) corridor hits
    nearby_buffer_meters: float = 800.0
    nearby_radius_factor: float = 2.5
    nearby_penalty_multiplier: float = 0.35

    # Community confirmation boost (capped so no single crowd surge explodes penalty)
    confirmation_bonus_per_extra: float = 0.05
    confirmation_max_multiplier: float = 1.40

    # Data freshness multipliers (ordered by ascending max_hours)
    freshness_tiers: tuple[FreshnessTier, ...] = (
        FreshnessTier(max_hours=6.0, multiplier=1.00, label="fresh"),
        FreshnessTier(max_hours=24.0, multiplier=0.90, label="recent"),
        FreshnessTier(max_hours=72.0, multiplier=0.78, label="aging"),
    )
    freshness_fallback_multiplier: float = 0.65
    freshness_fallback_label: str = "older"
    freshness_unknown_multiplier: float = 0.85

    # Smart Route Ranking composite weights (sum to 1.00)
    weight_safety: float = 0.55
    weight_time: float = 0.25
    weight_distance: float = 0.15
    weight_freshness: float = 0.05

    # Duplicate incident detection thresholds
    duplicate_distance_meters: float = 250.0
    duplicate_extended_distance_meters: float = 100.0
    duplicate_time_window_hours: float = 24.0
    duplicate_extended_time_window_hours: float = 48.0
    duplicate_min_similarity: float = 0.50


DEFAULT_SCORING_CONFIG = ScoringConfig()
