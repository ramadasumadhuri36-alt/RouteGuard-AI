from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import sqlite3
from typing import Iterator, Optional

from app.config import IS_VERCEL, get_settings

_initialized_db_path: Optional[str] = None


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS road_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    report_type TEXT NOT NULL CHECK (
        report_type IN ('closure', 'construction', 'hazard', 'flooding', 'accident', 'surface')
    ),
    severity TEXT NOT NULL CHECK (
        severity IN ('low', 'medium', 'high', 'critical')
    ),
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('active', 'resolved')
    ),
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    road_name TEXT NOT NULL DEFAULT '',
    radius_meters INTEGER NOT NULL DEFAULT 250,
    confirmations INTEGER NOT NULL DEFAULT 1,
    source TEXT NOT NULL DEFAULT 'user_reported' CHECK (
        source IN ('user_reported', 'simulated_demo')
    ),
    is_simulated INTEGER NOT NULL DEFAULT 0 CHECK (is_simulated IN (0, 1)),
    is_duplicate INTEGER NOT NULL DEFAULT 0 CHECK (is_duplicate IN (0, 1)),
    duplicate_of_id INTEGER,
    duplicate_similarity REAL,
    duplicate_reason TEXT NOT NULL DEFAULT '',
    reported_by TEXT NOT NULL DEFAULT 'Community Member',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON road_reports (status);
CREATE INDEX IF NOT EXISTS idx_reports_type ON road_reports (report_type);
CREATE INDEX IF NOT EXISTS idx_reports_simulated ON road_reports (is_simulated);

CREATE TABLE IF NOT EXISTS route_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    origin_label TEXT NOT NULL,
    origin_lat REAL NOT NULL,
    origin_lng REAL NOT NULL,
    destination_label TEXT NOT NULL,
    destination_lat REAL NOT NULL,
    destination_lng REAL NOT NULL,
    routes_count INTEGER NOT NULL,
    best_score REAL NOT NULL,
    include_simulated INTEGER NOT NULL DEFAULT 1,
    routing_provider TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"""


def _utc_iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def _seed_demo_reports() -> list[tuple]:
    """
    Transparent, explicitly labeled simulated demo records for prototyping
    around major Hyderabad, Telangana road corridors. Never presented as live verified data.
    """
    now = datetime.now(timezone.utc)
    return [
        (
            "Lane Closure — Metro & Utility Diversion",
            "SIMULATED DEMO ENTRY: Two lanes near the junction closed for underground utility shifting. Replace with live GHMC/traffic feeds in production.",
            "closure",
            "critical",
            "active",
            17.4274,
            78.4510,
            "Punjagutta Flyover Junction",
            320,
            6,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=3)),
            _utc_iso(now - timedelta(hours=1)),
        ),
        (
            "IT Corridor Flyover Construction Zone",
            "SIMULATED DEMO ENTRY: Ongoing pier work and barricading causing lane narrowing along the main Cyber Towers corridor.",
            "construction",
            "high",
            "active",
            17.4504,
            78.3808,
            "Hitech City — Cyber Towers",
            350,
            9,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=14)),
            _utc_iso(now - timedelta(hours=2)),
        ),
        (
            "Surface Waterlogging Advisory",
            "SIMULATED DEMO ENTRY: Example storm-drain pooling report used to demonstrate RouteGuard risk scoring and map overlays.",
            "flooding",
            "high",
            "active",
            17.4290,
            78.3765,
            "Gachibowli — Biodiversity Junction",
            320,
            4,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=5)),
            _utc_iso(now - timedelta(hours=2)),
        ),
        (
            "Scheduled Resurfacing & Uneven Patches",
            "SIMULATED DEMO ENTRY: Milled asphalt stretch along the service lane ahead of planned repaving.",
            "surface",
            "medium",
            "active",
            17.4435,
            78.4673,
            "Begumpet Flyover Corridor",
            250,
            3,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=9)),
            _utc_iso(now - timedelta(hours=4)),
        ),
        (
            "Temporary Barricade — Signal Maintenance",
            "SIMULATED DEMO ENTRY: Sample low-severity construction hazard for testing alternative route comparisons.",
            "construction",
            "low",
            "active",
            17.4948,
            78.3996,
            "Kukatpally — JNTU Junction",
            240,
            2,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=6)),
            _utc_iso(now - timedelta(hours=3)),
        ),
        (
            "Minor Debris Near Ring Road Merge",
            "SIMULATED DEMO ENTRY: Simulated roadside hazard demonstrating user confirmation weighting in the scoring engine.",
            "hazard",
            "medium",
            "active",
            17.3457,
            78.5522,
            "LB Nagar Ring Road Junction",
            280,
            5,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=7)),
            _utc_iso(now - timedelta(hours=1)),
        ),
        (
            "Resolved: Earlier Minor Fender-Bender",
            "SIMULATED DEMO ENTRY: Example resolved incident showing historical alert state in the road alert feed.",
            "accident",
            "medium",
            "resolved",
            17.4416,
            78.4872,
            "Secunderabad — Paradise Circle",
            220,
            4,
            "simulated_demo",
            1,
            "RouteGuard Demo Seed (Hyderabad)",
            _utc_iso(now - timedelta(hours=20)),
            _utc_iso(now - timedelta(hours=12)),
        ),
    ]


def get_connection() -> sqlite3.Connection:
    settings = get_settings()
    db_path = settings.resolved_db_path
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    if not IS_VERCEL:
        try:
            conn.execute("PRAGMA journal_mode = WAL;")
        except sqlite3.OperationalError:
            pass
    return conn


@contextmanager
def db_session() -> Iterator[sqlite3.Connection]:
    # Ensure schema/seed are initialized even on serverless platforms where ASGI lifespan may not run.
    ensure_db_initialized()
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def ensure_db_initialized() -> None:
    global _initialized_db_path
    db_path = str(get_settings().resolved_db_path)
    if _initialized_db_path != db_path:
        init_db()


def _ensure_duplicate_columns(conn: sqlite3.Connection) -> None:
    """Safely migrate existing SQLite databases without losing any records."""
    cols = {row[1] for row in conn.execute("PRAGMA table_info(road_reports)").fetchall()}
    migrations = [
        ("is_duplicate", "ALTER TABLE road_reports ADD COLUMN is_duplicate INTEGER NOT NULL DEFAULT 0"),
        ("duplicate_of_id", "ALTER TABLE road_reports ADD COLUMN duplicate_of_id INTEGER"),
        ("duplicate_similarity", "ALTER TABLE road_reports ADD COLUMN duplicate_similarity REAL"),
        ("duplicate_reason", "ALTER TABLE road_reports ADD COLUMN duplicate_reason TEXT NOT NULL DEFAULT ''"),
    ]
    for col_name, ddl in migrations:
        if col_name not in cols:
            conn.execute(ddl)


def init_db() -> None:
    """Create database tables, apply safe migrations, and optionally seed labeled demo reports."""
    global _initialized_db_path
    settings = get_settings()
    db_path = str(settings.resolved_db_path)
    conn = get_connection()
    try:
        conn.executescript(SCHEMA_SQL)
        _ensure_duplicate_columns(conn)
        if settings.seed_simulated_data:
            existing = conn.execute("SELECT COUNT(*) FROM road_reports").fetchone()[0]
            if existing == 0:
                conn.executemany(
                    """
                    INSERT INTO road_reports (
                        title, description, report_type, severity, status,
                        latitude, longitude, road_name, radius_meters, confirmations,
                        source, is_simulated, reported_by, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    _seed_demo_reports(),
                )
        conn.commit()
        _initialized_db_path = db_path
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
