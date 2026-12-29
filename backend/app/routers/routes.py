from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException

from app.config import get_settings
from app.database import db_session
from app.routers.reports import row_to_report
from app.schemas import DataTransparency, RouteAnalyzeRequest, RouteAnalyzeResponse
from app.services.reliability import analyze_routes
from app.services.routing import RoutingServiceError, fetch_osrm_routes

router = APIRouter(prefix="/api/routes", tags=["routes"])


@router.post("/analyze", response_model=RouteAnalyzeResponse)
async def analyze_route_options(payload: RouteAnalyzeRequest) -> RouteAnalyzeResponse:
    # Guard against identical origin & destination
    if (
        abs(payload.origin.lat - payload.destination.lat) < 0.0005
        and abs(payload.origin.lng - payload.destination.lng) < 0.0005
    ):
        raise HTTPException(
            status_code=400,
            detail="Origin and destination are too close. Please choose two distinct locations.",
        )

    try:
        raw_routes = await fetch_osrm_routes(payload.origin, payload.destination)
    except RoutingServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    with db_session() as conn:
        if payload.include_simulated:
            rows = conn.execute(
                "SELECT * FROM road_reports WHERE status = 'active' ORDER BY id DESC"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM road_reports WHERE status = 'active' AND is_simulated = 0 ORDER BY id DESC"
            ).fetchall()
        all_active_reports = [row_to_report(r) for r in rows]

    # Exclude flagged potential duplicates so duplicate submissions never distort scores
    active_reports = [r for r in all_active_reports if not r.is_duplicate]
    excluded_duplicates = len(all_active_reports) - len(active_reports)

    analyzed = analyze_routes(raw_routes, active_reports)
    recommended = next((r for r in analyzed if r.is_recommended), analyzed[0])
    settings = get_settings()
    analyzed_at = datetime.now(timezone.utc).isoformat()

    # Persist analysis metadata for dashboard metrics
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO route_analyses (
                origin_label, origin_lat, origin_lng,
                destination_label, destination_lat, destination_lng,
                routes_count, best_score, include_simulated, routing_provider, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.origin.label or f"{payload.origin.lat:.4f}, {payload.origin.lng:.4f}",
                payload.origin.lat,
                payload.origin.lng,
                payload.destination.label or f"{payload.destination.lat:.4f}, {payload.destination.lng:.4f}",
                payload.destination.lat,
                payload.destination.lng,
                len(analyzed),
                recommended.reliability_score,
                1 if payload.include_simulated else 0,
                settings.osrm_base_url,
                analyzed_at,
            ),
        )

    transparency = DataTransparency(
        routing_source=f"OpenStreetMap / OSRM ({settings.osrm_base_url})",
        live_traffic_available=False,
        live_traffic_note=(
            "Live traffic congestion and municipal DOT feeds are NOT connected in this prototype. "
            "Duration estimates come strictly from OSRM baseline road speeds."
        ),
        verification_status=(
            "User reports + explicitly labeled simulated demo records"
            if payload.include_simulated
            else "User-submitted reports only (simulated demo records excluded)"
        ),
        simulated_reports_included=payload.include_simulated,
        excluded_duplicate_count=excluded_duplicates,
        scoring_model_version="deterministic-v1.1",
    )

    return RouteAnalyzeResponse(
        origin=payload.origin,
        destination=payload.destination,
        routes=analyzed,
        recommended_route_id=recommended.route_id,
        transparency=transparency,
        analyzed_at=analyzed_at,
    )
