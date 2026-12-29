from dataclasses import dataclass, field
import httpx

from app.config import get_settings
from app.schemas import Coordinate, RouteStep


class RoutingServiceError(RuntimeError):
    """Raised when the upstream OSRM routing engine fails or returns no route."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


@dataclass
class RawRoute:
    distance_meters: float
    duration_seconds: float
    summary: str
    geometry_lat_lng: list[list[float]]  # [[lat, lng], ...]
    waypoints_count: int
    steps: list[RouteStep] = field(default_factory=list)


def _format_step_instruction(step: dict) -> str:
    maneuver = step.get("maneuver") or {}
    m_type = str(maneuver.get("type") or "continue").lower()
    modifier = str(maneuver.get("modifier") or "").replace("_", " ").strip()
    road = str(step.get("name") or "").strip()

    if m_type == "depart":
        base = f"Start{' heading ' + modifier if modifier else ''}"
    elif m_type == "arrive":
        return "Arrive at destination"
    elif m_type in ("roundabout", "rotary"):
        exit_num = maneuver.get("exit")
        base = f"Take roundabout exit {exit_num}" if exit_num else "Enter roundabout"
    elif m_type == "turn":
        base = f"Turn {modifier}" if modifier else "Turn"
    elif m_type == "merge":
        base = f"Merge {modifier}" if modifier else "Merge"
    elif m_type in ("on ramp", "off ramp"):
        base = f"Take ramp{' ' + modifier if modifier else ''}"
    elif m_type == "fork":
        base = f"Keep {modifier}" if modifier else "Take fork"
    elif m_type == "end of road":
        base = f"At end of road, turn {modifier}" if modifier else "Turn at end of road"
    elif m_type == "new name":
        base = "Continue onto"
    else:
        base = f"Continue {modifier}" if modifier else "Continue straight"

    if road:
        if base.endswith("onto"):
            return f"{base} {road}"
        return f"{base} onto {road}"
    return base


def _extract_steps(route: dict) -> list[RouteStep]:
    extracted: list[RouteStep] = []
    idx = 0
    for leg in route.get("legs") or []:
        for step in leg.get("steps") or []:
            maneuver = step.get("maneuver") or {}
            loc = maneuver.get("location")
            if not loc or len(loc) < 2:
                continue
            extracted.append(
                RouteStep(
                    index=idx,
                    instruction=_format_step_instruction(step),
                    road_name=str(step.get("name") or "").strip(),
                    maneuver_type=str(maneuver.get("type") or "continue"),
                    modifier=str(maneuver.get("modifier") or ""),
                    distance_meters=round(float(step.get("distance", 0.0)), 1),
                    duration_seconds=round(float(step.get("duration", 0.0)), 1),
                    # OSRM maneuver.location is [lon, lat]; convert to [lat, lng] for Leaflet
                    location=[float(loc[1]), float(loc[0])],
                )
            )
            idx += 1
    return extracted


def _extract_summary(route: dict) -> str:
    legs = route.get("legs") or []
    summaries = [leg.get("summary", "").strip() for leg in legs if leg.get("summary")]
    if summaries:
        return " → ".join(dict.fromkeys(summaries))
    return "OpenStreetMap road corridor"


async def fetch_osrm_routes(origin: Coordinate, destination: Coordinate) -> list[RawRoute]:
    """
    Request real driving routes (including alternatives) from the OSRM API.
    Coordinates are sent as {lng},{lat} per OSRM specification and converted to
    [[lat, lng], ...] for direct Leaflet polyline rendering.
    """
    settings = get_settings()
    coords = f"{origin.lng:.6f},{origin.lat:.6f};{destination.lng:.6f},{destination.lat:.6f}"
    url = f"{settings.osrm_base_url.rstrip('/')}/route/v1/driving/{coords}"
    params = {
        "alternatives": "3",
        "overview": "full",
        "geometries": "geojson",
        "steps": "true",
    }
    headers = {
        "User-Agent": settings.nominatim_user_agent,
        "Accept": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=settings.http_timeout_seconds) as client:
            response = await client.get(url, params=params, headers=headers)
    except httpx.TimeoutException as exc:
        raise RoutingServiceError(
            "OSRM routing engine timed out while computing routes. Please retry.",
            status_code=504,
        ) from exc
    except httpx.RequestError as exc:
        raise RoutingServiceError(
            f"Unable to reach OSRM routing service ({exc.__class__.__name__}). Check your internet connection or OSRM_BASE_URL.",
            status_code=503,
        ) from exc

    if response.status_code == 429:
        raise RoutingServiceError(
            "Public OSRM server rate limit reached. Please wait briefly before retrying.",
            status_code=429,
        )
    if response.status_code >= 400:
        raise RoutingServiceError(
            f"OSRM routing service returned HTTP {response.status_code}.",
            status_code=502,
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise RoutingServiceError("OSRM routing service returned invalid JSON.", status_code=502) from exc

    if payload.get("code") != "Ok" or not payload.get("routes"):
        message = payload.get("message") or "No drivable road route found between the selected points."
        raise RoutingServiceError(message, status_code=404)

    routes: list[RawRoute] = []
    for raw in payload["routes"]:
        geojson_coords = (raw.get("geometry") or {}).get("coordinates") or []
        # GeoJSON order is [lon, lat]; Leaflet expects [lat, lon]
        geometry_lat_lng = [[float(coord[1]), float(coord[0])] for coord in geojson_coords]
        legs = raw.get("legs") or []
        steps_count = sum(len(leg.get("steps") or []) for leg in legs)
        if len(geometry_lat_lng) < 2:
            continue

        steps = _extract_steps(raw)
        routes.append(
            RawRoute(
                distance_meters=float(raw.get("distance", 0.0)),
                duration_seconds=float(raw.get("duration", 0.0)),
                summary=_extract_summary(raw),
                geometry_lat_lng=geometry_lat_lng,
                waypoints_count=len(steps) or steps_count,
                steps=steps,
            )
        )

    if not routes:
        raise RoutingServiceError("OSRM returned empty route geometry.", status_code=502)

    return routes
