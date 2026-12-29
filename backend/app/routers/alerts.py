from datetime import datetime, timezone
from fastapi import APIRouter, Query

from app.config import get_settings
from app.database import db_session
from app.routers.reports import row_to_report
from app.schemas import AlertDashboardResponse, AlertSummary, DataTransparency

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("", response_model=AlertDashboardResponse)
def get_alerts_dashboard(include_simulated: bool = Query(default=True)) -> AlertDashboardResponse:
    settings = get_settings()
    sim_clause = "" if include_simulated else "WHERE is_simulated = 0"
    active_sim_clause = "AND is_simulated = 0" if not include_simulated else ""

    with db_session() as conn:
        all_rows = conn.execute(f"SELECT * FROM road_reports {sim_clause}").fetchall()
        active_rows = conn.execute(
            f"""
            SELECT * FROM road_reports
            WHERE status = 'active' {active_sim_clause}
            ORDER BY
                CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
                confirmations DESC,
                datetime(created_at) DESC
            """
        ).fetchall()
        resolved_rows = conn.execute(
            f"""
            SELECT * FROM road_reports
            WHERE status = 'resolved' {active_sim_clause}
            ORDER BY datetime(updated_at) DESC
            LIMIT 10
            """
        ).fetchall()
        recent_analyses_count = conn.execute("SELECT COUNT(*) FROM route_analyses").fetchone()[0]

    all_reports = [row_to_report(r) for r in all_rows]
    active_alerts = [row_to_report(r) for r in active_rows]
    recent_resolved = [row_to_report(r) for r in resolved_rows]

    summary = AlertSummary(
        total_reports=len(all_reports),
        active_alerts=sum(1 for r in active_alerts if not r.is_duplicate),
        resolved_alerts=sum(1 for r in all_reports if r.status == "resolved"),
        critical_active=sum(1 for r in active_alerts if r.severity == "critical" and not r.is_duplicate),
        high_active=sum(1 for r in active_alerts if r.severity == "high" and not r.is_duplicate),
        closures_active=sum(1 for r in active_alerts if r.report_type == "closure" and not r.is_duplicate),
        construction_active=sum(1 for r in active_alerts if r.report_type == "construction" and not r.is_duplicate),
        community_submitted_count=sum(1 for r in all_reports if not r.is_simulated),
        simulated_demo_count=sum(1 for r in all_reports if r.is_simulated),
        flagged_duplicates_count=sum(1 for r in all_reports if r.is_duplicate),
        recent_analyses_count=recent_analyses_count,
    )

    transparency = DataTransparency(
        routing_source=f"OpenStreetMap / OSRM ({settings.osrm_base_url})",
        live_traffic_available=False,
        live_traffic_note=(
            "Alert records originate from the local SQLite database. "
            "Simulated demo entries are clearly tagged and never represented as verified live feeds."
        ),
        verification_status=(
            "Includes clearly labeled simulated demo reports"
            if include_simulated
            else "Showing user-submitted reports only"
        ),
        simulated_reports_included=include_simulated,
    )

    return AlertDashboardResponse(
        summary=summary,
        active_alerts=active_alerts,
        recent_resolved=recent_resolved,
        transparency=transparency,
        generated_at=datetime.now(timezone.utc).isoformat(),
    )
