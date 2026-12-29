"""
Geocoding service backed by real OpenStreetMap data.

Policy compliance & reliability:
  1. Primary: OpenStreetMap Nominatim with a global <=1 req/sec rate limiter,
     in-memory TTL cache (avoids duplicate upstream calls), pooled HTTP client,
     and one automatic retry on transient connection resets.
  2. Fallback: Komoot Photon (open-source geocoder built on OpenStreetMap data
     designed for interactive search-as-you-type) if Nominatim returns a
     ConnectError, Timeout, or 429 rate-limit response.
  3. Never fabricates fake addresses: raises GeocodingServiceError if both fail.
"""

import asyncio
from collections import OrderedDict
import time
from typing import Optional
import httpx

from app.config import get_settings
from app.schemas import GeocodeResult


MAX_CACHE_ENTRIES = 256

_cache: OrderedDict[tuple[str, int], tuple[float, list[GeocodeResult]]] = OrderedDict()
_rate_lock = asyncio.Lock()
_last_nominatim_call_ts = 0.0
_http_client: Optional[httpx.AsyncClient] = None


class GeocodingServiceError(RuntimeError):
    """Raised when upstream OpenStreetMap geocoding requests fail."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def _get_client() -> httpx.AsyncClient:
    global _http_client
    if _http_client is None or _http_client.is_closed:
        settings = get_settings()
        _http_client = httpx.AsyncClient(
            timeout=httpx.Timeout(settings.http_timeout_seconds, connect=6.0),
            headers={
                "User-Agent": settings.nominatim_user_agent,
                "Accept": "application/json",
                "Accept-Language": "en",
            },
            limits=httpx.Limits(max_keepalive_connections=10, max_connections=20),
        )
    return _http_client


async def close_geocoding_client() -> None:
    """Close the shared HTTP client gracefully on app shutdown."""
    global _http_client
    if _http_client is not None and not _http_client.is_closed:
        await _http_client.aclose()
        _http_client = None


def _cache_get(key: tuple[str, int]) -> Optional[list[GeocodeResult]]:
    entry = _cache.get(key)
    if not entry:
        return None
    expires_at, results = entry
    if time.monotonic() > expires_at:
        _cache.pop(key, None)
        return None
    _cache.move_to_end(key)
    return results


def _cache_set(key: tuple[str, int], results: list[GeocodeResult]) -> None:
    settings = get_settings()
    ttl = max(30, settings.geocode_cache_ttl_seconds)
    _cache[key] = (time.monotonic() + ttl, results)
    _cache.move_to_end(key)
    while len(_cache) > MAX_CACHE_ENTRIES:
        _cache.popitem(last=False)


async def _respect_nominatim_rate_limit() -> None:
    """Ensure at least nominatim_min_interval_seconds between Nominatim calls."""
    global _last_nominatim_call_ts
    settings = get_settings()
    min_interval = max(1.0, settings.nominatim_min_interval_seconds)
    async with _rate_lock:
        elapsed = time.monotonic() - _last_nominatim_call_ts
        if elapsed < min_interval:
            await asyncio.sleep(min_interval - elapsed)
        _last_nominatim_call_ts = time.monotonic()


async def _query_nominatim(cleaned: str, limit: int) -> list[GeocodeResult]:
    settings = get_settings()
    url = f"{settings.nominatim_base_url.rstrip('/')}/search"
    params = {
        "q": cleaned,
        "format": "jsonv2",
        "limit": limit,
        "addressdetails": 1,
    }
    client = _get_client()
    last_exc: Optional[Exception] = None

    # One gentle retry on transient network/connect hiccups
    for attempt in range(2):
        await _respect_nominatim_rate_limit()
        try:
            response = await client.get(url, params=params)
        except httpx.TimeoutException as exc:
            last_exc = exc
            if attempt == 0:
                continue
            raise GeocodingServiceError(
                "OpenStreetMap Nominatim timed out.", status_code=504
            ) from exc
        except httpx.RequestError as exc:
            last_exc = exc
            if attempt == 0:
                await asyncio.sleep(0.5)
                continue
            raise GeocodingServiceError(
                f"Unable to reach OpenStreetMap Nominatim service ({exc.__class__.__name__}).",
                status_code=503,
            ) from exc

        if response.status_code == 429:
            raise GeocodingServiceError(
                "OpenStreetMap Nominatim rate limit reached (max 1 req/sec).",
                status_code=429,
            )
        if response.status_code >= 400:
            raise GeocodingServiceError(
                f"OpenStreetMap Nominatim returned HTTP {response.status_code}.",
                status_code=502,
            )

        try:
            payload = response.json()
        except ValueError as exc:
            raise GeocodingServiceError(
                "Nominatim returned invalid JSON.", status_code=502
            ) from exc

        results: list[GeocodeResult] = []
        for item in payload:
            try:
                results.append(
                    GeocodeResult(
                        display_name=item["display_name"],
                        lat=float(item["lat"]),
                        lng=float(item["lon"]),
                        place_type=item.get("type", ""),
                        source="openstreetmap_nominatim",
                    )
                )
            except (KeyError, ValueError, TypeError):
                continue
        return results

    raise GeocodingServiceError(
        f"Unable to reach OpenStreetMap Nominatim service ({last_exc.__class__.__name__ if last_exc else 'Unknown'}).",
        status_code=503,
    )


def _format_photon_display_name(props: dict) -> str:
    parts = [
        props.get("name"),
        props.get("street"),
        props.get("district") or props.get("suburb") or props.get("locality"),
        props.get("city"),
        props.get("state"),
        props.get("country"),
    ]
    deduped = list(dict.fromkeys([str(p).strip() for p in parts if p and str(p).strip()]))
    return ", ".join(deduped) if deduped else "OpenStreetMap Location"


async def _query_photon(cleaned: str, limit: int) -> list[GeocodeResult]:
    """
    Query Komoot Photon (powered by real OpenStreetMap data) as an automatic
    fallback when Nominatim drops connections or hits rate limits.
    """
    settings = get_settings()
    url = f"{settings.photon_base_url.rstrip('/')}/api/"
    params = {"q": cleaned, "limit": limit, "lang": "en"}
    client = _get_client()

    try:
        response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise GeocodingServiceError(
            "OpenStreetMap fallback geocoder (Photon) timed out.", status_code=504
        ) from exc
    except httpx.RequestError as exc:
        raise GeocodingServiceError(
            f"Unable to reach OpenStreetMap Photon fallback ({exc.__class__.__name__}).",
            status_code=503,
        ) from exc

    if response.status_code >= 400:
        raise GeocodingServiceError(
            f"OpenStreetMap Photon fallback returned HTTP {response.status_code}.",
            status_code=502,
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise GeocodingServiceError("Photon returned invalid JSON.", status_code=502) from exc

    features = payload.get("features") or []
    results: list[GeocodeResult] = []
    for feat in features:
        try:
            coords = feat["geometry"]["coordinates"]  # [lon, lat]
            props = feat.get("properties") or {}
            results.append(
                GeocodeResult(
                    display_name=_format_photon_display_name(props),
                    lat=float(coords[1]),
                    lng=float(coords[0]),
                    place_type=str(props.get("osm_value") or props.get("type") or ""),
                    source="openstreetmap_photon",
                )
            )
        except (KeyError, IndexError, ValueError, TypeError):
            continue
    return results


async def search_places(query: str, limit: int = 6) -> list[GeocodeResult]:
    """
    Search real OpenStreetMap places with caching, Nominatim 1 req/sec rate limiting,
    and automatic fallback to OpenStreetMap-based Photon if Nominatim is unreachable.
    """
    cleaned = " ".join(query.strip().split())
    if len(cleaned) < 2:
        return []

    bounded_limit = min(max(limit, 1), 10)
    cache_key = (cleaned.lower(), bounded_limit)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    nominatim_error: Optional[GeocodingServiceError] = None
    try:
        results = await _query_nominatim(cleaned, bounded_limit)
        _cache_set(cache_key, results)
        return results
    except GeocodingServiceError as exc:
        nominatim_error = exc

    # Automatic fallback to real OpenStreetMap data via Photon
    try:
        results = await _query_photon(cleaned, bounded_limit)
        _cache_set(cache_key, results)
        return results
    except GeocodingServiceError as photon_error:
        raise GeocodingServiceError(
            f"{nominatim_error} Fallback also failed: {photon_error} "
            "You can click 'Pick on map' to select coordinates directly.",
            status_code=nominatim_error.status_code if nominatim_error else 503,
        ) from photon_error
