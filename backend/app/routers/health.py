import sqlite3
from fastapi import APIRouter, HTTPException

from app.config import get_settings
from app.database import db_session

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check() -> dict:
    settings = get_settings()
    try:
        with db_session() as conn:
            reports_count = conn.execute("SELECT COUNT(*) FROM road_reports").fetchone()[0]
            simulated_count = conn.execute(
                "SELECT COUNT(*) FROM road_reports WHERE is_simulated = 1"
            ).fetchone()[0]
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database health check failed: {exc}",
        ) from exc

    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "database": "connected",
        "reports_total": reports_count,
        "simulated_demo_reports": simulated_count,
        "routing_provider": settings.osrm_base_url,
        "geocoding_provider": settings.nominatim_base_url,
        "geocoding_fallback_provider": settings.photon_base_url,
        "live_traffic_available": False,
        "data_honesty_note": (
            "Uses real OpenStreetMap geocoding and OSRM routing when reachable. "
            "No live traffic feeds are connected; demo seed reports (Hyderabad, Telangana) are explicitly labeled."
        ),
    }
