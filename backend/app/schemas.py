from typing import Literal, Optional
from pydantic import BaseModel, Field


ReportType = Literal["closure", "construction", "hazard", "flooding", "accident", "surface"]
Severity = Literal["low", "medium", "high", "critical"]
ReportStatus = Literal["active", "resolved"]
ReportSource = Literal["user_reported", "simulated_demo"]


class Coordinate(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    label: Optional[str] = Field(default="", max_length=200)


class GeocodeResult(BaseModel):
    display_name: str
    lat: float
    lng: float
    place_type: str = ""
    source: str = "openstreetmap_nominatim"


class ReportCreate(BaseModel):
    title: str = Field(..., min_length=4, max_length=140)
    description: str = Field(..., min_length=8, max_length=1000)
    report_type: ReportType
    severity: Severity
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    road_name: str = Field(default="", max_length=140)
    radius_meters: int = Field(default=250, ge=50, le=2000)
    reported_by: str = Field(default="Community Member", min_length=2, max_length=80)


class ReportStatusUpdate(BaseModel):
    status: ReportStatus


class ReportOut(BaseModel):
    id: int
    title: str
    description: str
    report_type: ReportType
    severity: Severity
    status: ReportStatus
    latitude: float
    longitude: float
    road_name: str
    radius_meters: int
    confirmations: int
    source: ReportSource
    is_simulated: bool
    is_duplicate: bool = False
    duplicate_of_id: Optional[int] = None
    duplicate_similarity: Optional[float] = None
    duplicate_reason: str = ""
    reported_by: str
    created_at: str
    updated_at: str


class DuplicateCheckRequest(BaseModel):
    title: str = Field(default="", max_length=140)
    road_name: str = Field(default="", max_length=140)
    report_type: ReportType
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class DuplicateMatch(BaseModel):
    report: ReportOut
    distance_meters: float
    hours_apart: float
    category_match: bool
    title_similarity: float
    similarity_score: float
    reason: str


class DuplicateCheckResponse(BaseModel):
    is_potential_duplicate: bool
    matches: list[DuplicateMatch]
    thresholds: dict[str, float]


class ReportCreateResponse(ReportOut):
    duplicate_matches: list[DuplicateMatch] = []


class RouteAnalyzeRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate
    include_simulated: bool = True


class ScoringFactor(BaseModel):
    code: str
    label: str
    delta: float
    distance_meters: Optional[float] = None
    impact_zone: Optional[Literal["direct", "nearby", "baseline", "data_limitation"]] = None
    report_id: Optional[int] = None
    report_type: Optional[ReportType] = None
    severity: Optional[Severity] = None
    is_simulated: bool = False
    explanation: str


class MatchedReport(BaseModel):
    report: ReportOut
    distance_meters: float
    impact_zone: Literal["direct", "nearby"]
    penalty_applied: float


class RouteStep(BaseModel):
    index: int
    instruction: str
    road_name: str = ""
    maneuver_type: str = "turn"
    modifier: str = ""
    distance_meters: float
    duration_seconds: float
    location: list[float]  # [lat, lng]


class RankingBreakdown(BaseModel):
    safety_component: float
    time_component: float
    distance_component: float
    freshness_component: float
    composite_score: float
    weights: dict[str, float]
    explanation: str


class AnalyzedRoute(BaseModel):
    route_id: str
    index: int
    label: str
    is_recommended: bool
    classifications: list[Literal["fastest", "safest", "recommended"]] = []
    ranking_score: float = 0.0
    ranking_breakdown: Optional[RankingBreakdown] = None
    distance_meters: float
    duration_seconds: float
    summary: str
    geometry: list[list[float]]  # [[lat, lng], ...] for Leaflet
    steps: list[RouteStep] = []
    reliability_score: float
    risk_level: Literal["low", "moderate", "high", "critical"]
    confidence_level: Literal["low", "low-moderate", "moderate"]
    explanation_summary: str
    hazard_categories: list[ReportType] = []
    positive_factors: list[str] = []
    data_freshness_label: str = "no active reports"
    data_freshness_score: float = 75.0
    insufficient_data_warning: str = ""
    factors: list[ScoringFactor]
    matched_reports: list[MatchedReport]
    includes_simulated_impacts: bool
    simulated_impact_count: int
    user_impact_count: int
    waypoints_count: int


class DataTransparency(BaseModel):
    routing_source: str
    live_traffic_available: bool = False
    live_traffic_note: str
    verification_status: str
    simulated_reports_included: bool
    excluded_duplicate_count: int = 0
    scoring_model_version: str = "deterministic-v1.1"


class RouteAnalyzeResponse(BaseModel):
    origin: Coordinate
    destination: Coordinate
    routes: list[AnalyzedRoute]
    recommended_route_id: str
    transparency: DataTransparency
    analyzed_at: str


class AlertSummary(BaseModel):
    total_reports: int
    active_alerts: int
    resolved_alerts: int
    critical_active: int
    high_active: int
    closures_active: int
    construction_active: int
    community_submitted_count: int
    simulated_demo_count: int
    flagged_duplicates_count: int = 0
    recent_analyses_count: int


class AlertDashboardResponse(BaseModel):
    summary: AlertSummary
    active_alerts: list[ReportOut]
    recent_resolved: list[ReportOut]
    transparency: DataTransparency
    generated_at: str


class AssistantMatchedReportSnapshot(BaseModel):
    report_id: int
    title: str
    report_type: ReportType
    severity: Severity
    road_name: str = ""
    distance_meters: float
    impact_zone: Literal["direct", "nearby"]
    penalty_applied: float
    confirmations: int = 1
    is_simulated: bool = False


class AssistantFactorSnapshot(BaseModel):
    label: str
    delta: float
    explanation: str
    impact_zone: Optional[str] = None
    is_simulated: bool = False


class AssistantRouteSnapshot(BaseModel):
    route_id: str
    label: str
    summary: str = ""
    is_recommended: bool = False
    classifications: list[str] = []
    ranking_score: float = 0.0
    distance_meters: float
    duration_seconds: float
    reliability_score: float
    risk_level: Literal["low", "moderate", "high", "critical"]
    confidence_level: Literal["low", "low-moderate", "moderate"]
    explanation_summary: str = ""
    hazard_categories: list[str] = []
    positive_factors: list[str] = []
    data_freshness_label: str = ""
    insufficient_data_warning: str = ""
    matched_reports: list[AssistantMatchedReportSnapshot] = []
    factors: list[AssistantFactorSnapshot] = []
    simulated_impact_count: int = 0
    user_impact_count: int = 0


class AssistantChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=4000)


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    include_simulated: bool = True
    origin_label: Optional[str] = Field(default=None, max_length=200)
    destination_label: Optional[str] = Field(default=None, max_length=200)
    selected_route_id: Optional[str] = Field(default=None, max_length=80)
    scoring_model_version: Optional[str] = Field(default="deterministic-v1.1", max_length=40)
    routes: list[AssistantRouteSnapshot] = Field(default_factory=list, max_length=10)
    history: list[AssistantChatMessage] = Field(default_factory=list, max_length=20)


class AssistantChatResponse(BaseModel):
    reply: str
    mode: Literal["rule_based", "ai_api"]
    mode_label: str
    intent: str
    sources_used: list[str]
    suggested_questions: list[str]
    referenced_report_ids: list[int] = []
    data_disclaimer: str
    generated_at: str
