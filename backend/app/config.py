from functools import lru_cache
import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parent.parent
IS_VERCEL = os.environ.get("VERCEL") == "1" or bool(os.environ.get("VERCEL_ENV"))


class Settings(BaseSettings):
    """Application settings loaded from environment variables or backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RouteGuard AI API"
    app_version: str = "0.1.0"
    database_path: str = "data/routeguard.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://route-guard-ai.vercel.app"
    osrm_base_url: str = "https://router.project-osrm.org"
    nominatim_base_url: str = "https://nominatim.openstreetmap.org"
    photon_base_url: str = "https://photon.komoot.io"
    nominatim_user_agent: str = "RouteGuardAI-Prototype/0.1 (local-dev-demo)"
    nominatim_min_interval_seconds: float = 1.1
    geocode_cache_ttl_seconds: int = 600
    http_timeout_seconds: float = 12.0
    seed_simulated_data: bool = True

    @property
    def resolved_db_path(self) -> Path:
        path = Path(self.database_path)
        if not path.is_absolute():
            # Vercel's deployment filesystem is read-only; only /tmp is writable.
            if IS_VERCEL:
                return Path("/tmp") / path.name
            path = BACKEND_ROOT / path
        return path

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
