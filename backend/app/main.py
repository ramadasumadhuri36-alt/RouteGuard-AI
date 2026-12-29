from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import init_db
from app.routers import alerts, assistant, geocode, health, reports, routes
from app.services.geocoding import close_geocoding_client


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield
    await close_geocoding_client()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Intelligent road verification and navigation prototype using real OpenStreetMap/OSRM "
            "routing with transparent, deterministic route reliability scoring and SQLite community reports."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An unexpected server error occurred.",
                "error_type": exc.__class__.__name__,
            },
        )

    app.include_router(health.router)
    app.include_router(geocode.router)
    app.include_router(routes.router)
    app.include_router(reports.router)
    app.include_router(alerts.router)
    app.include_router(assistant.router)

    @app.get("/", tags=["root"])
    def root() -> dict:
        return {
            "service": settings.app_name,
            "docs": "/docs",
            "health": "/api/health",
        }

    return app


app = create_app()
