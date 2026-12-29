from fastapi import APIRouter, HTTPException, Query

from app.schemas import GeocodeResult
from app.services.geocoding import GeocodingServiceError, search_places

router = APIRouter(prefix="/api/geocode", tags=["geocoding"])


@router.get("/search", response_model=list[GeocodeResult])
async def geocode_search(
    q: str = Query(..., min_length=2, max_length=160, description="Location query"),
    limit: int = Query(default=6, ge=1, le=10),
) -> list[GeocodeResult]:
    try:
        return await search_places(q, limit=limit)
    except GeocodingServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
