# RouteGuard AI

An intelligent road verification and navigation platform that helps drivers and planners identify potentially unreliable corridors by combining **real OpenStreetMap routing** with **road closure, construction, and community condition reports** — enhanced by a **grounded AI Journey Assistant**.

> **Data Honesty & Transparency**
> - **Real data:** Geocoding uses OpenStreetMap Nominatim (with Photon fallback). Driving routes, distances, alternatives, and baseline durations come from the public OSRM API.
> - **Not fabricated:** Live traffic congestion, speed cameras, weather feeds, and official municipal DOT feeds are **not** connected in this prototype. Duration estimates reflect OSRM free-flow speeds only, and confidence is capped accordingly.
> - **Simulated data:** Initial seeded SQLite road reports (Hyderabad, Telangana corridors) are explicitly marked `is_simulated = 1`, tagged with amber **Simulated Demo** badges across the UI, and can be toggled off at any time.
> - **Assistant mode:** The Journey Assistant operates in a clearly labeled **Rule-Based Mode** using only analyzed route data and local SQLite reports when no external AI API is configured.

---

## Problem Statement

Navigation apps typically optimize for baseline travel time without explaining **why** a route may be unreliable due to localized road closures, construction zones, waterlogging, or unverified community hazards. Conversely, opaque "black box" AI assistants risk fabricating traffic or incident claims. **RouteGuard AI** addresses this by pairing real OpenStreetMap/OSRM geometry with a transparent, deterministic reliability score and strictly grounded incident reporting.

---

## Key Features

1. **Command Dashboard** — KPI cards (active alerts, closures/construction, user vs. simulated data counts, logged route analyses), interactive corridor map, priority alerts, and quick corridor launchers.
2. **Route Analyzer & Source/Destination Input** — OpenStreetMap Nominatim autocomplete search (with Photon fallback), swap origin/destination, click-on-map pin selection, and preset test corridors.
3. **Interactive Map (Leaflet)** — Dark slate and OSM standard basemap toggle, clickable alternative route polylines colored by reliability score, glowing active route, report markers, dashed rings for simulated demo entries, and rich popups.
4. **Alternative Route Comparison** — Side-by-side route cards and comparison table with reliability scores, baseline ETA, distance, alert hits, and confidence level.
5. **Transparent Route Reliability Scoring (`deterministic-v1.1`)** — Computes point-to-segment distances in meters from active SQLite reports to the real OSRM polyline. Every point deduction is listed with report source, distance, severity, and confirmation multiplier.
6. **AI Journey Assistant (Rule-Based Mode)** — Integrated chat interface (dedicated sidebar view + docked drawer across all dashboard tabs) that answers questions about the selected route, safety scores, hazards, alternative comparisons, and data transparency strictly from project data. Supports Enter-to-send, Send button, suggested prompts, loading, empty, and error/retry states.
7. **Road Closure & Construction Reports** — Modal form with map click-to-pin coordinates, configurable impact radius, severity, duplicate-detection guard, and SQLite persistence.
8. **Community Road Condition Reports & Alert Dashboard** — Filterable feeds by type, status, and origin (`User Report` vs. `Simulated Demo`), with confirmation upvotes, resolve/reopen lifecycle, and delete controls.
9. **Light & Dark Theme Support** — Responsive dark navy / electric blue design with a light theme toggle.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Leaflet 1.9, Lucide React |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, HTTPX |
| **Database** | SQLite (local WAL-mode persistence with safe schema migrations) |
| **Routing & Geocoding** | OpenStreetMap Nominatim, Photon fallback, public OSRM API |

---

## Architecture Overview

```
RouteGuard AI/
├── backend/                     # Python FastAPI + SQLite
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py              # App factory, CORS, lifespan DB init, exception handler
│       ├── config.py            # Environment settings (OSRM, Nominatim, DB path)
│       ├── database.py          # SQLite schema + labeled simulated demo seed
│       ├── schemas.py           # Pydantic v2 API models
│       ├── services/
│       │   ├── geocoding.py     # Nominatim search + Photon fallback
│       │   ├── routing.py       # OSRM alternatives & GeoJSON routing
│       │   ├── reliability.py   # Deterministic polyline proximity scoring engine
│       │   ├── scoring_config.py
│       │   ├── duplicate_detection.py
│       │   └── assistant.py     # Grounded rule-based Journey Assistant
│       └── routers/
│           ├── health.py        # GET /api/health
│           ├── geocode.py       # GET /api/geocode/search
│           ├── routes.py        # POST /api/routes/analyze
│           ├── reports.py       # CRUD + verify/status/duplicate check
│           ├── alerts.py        # GET /api/alerts dashboard summary
│           └── assistant.py     # POST /api/assistant/chat
│
└── frontend/                    # React 18 + Vite + Tailwind CSS + Leaflet
    ├── package.json
    ├── vite.config.js           # Proxies /api -> http://127.0.0.1:8000
    ├── tailwind.config.js
    └── src/
        ├── api/client.js
        ├── hooks/
        ├── utils/
        └── components/
            ├── Assistant/       # JourneyAssistant chat UI (full & drawer)
            ├── Layout/          # Sidebar & TopBar
            ├── Common/          # Badge, StatCard, DataBanner, ErrorAlert
            ├── Map/             # Interactive Leaflet RouteMap
            ├── Routing/         # RoutePlanner, RouteCard, ScoreBreakdown, NavigationHUD
            ├── Reports/         # ReportModal, ReportFeed
            ├── Dashboard/       # DashboardOverview, AlertsPanel, MethodologyView
            ├── Landing/         # Product landing page
            └── Splash/          # App splash screen
```

---

## Installation Instructions

### Prerequisites
- **Node.js** 18+
- **Python** 3.11+

> **Windows PowerShell note:** If `npm` fails due to execution policy blocking `npm.ps1`, use `npm.cmd`. If `python` triggers the Microsoft Store alias, use `py -3` or the full path to your installed Python interpreter.

### 1. Backend Setup (FastAPI + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env   # optional, defaults work out of the box
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- SQLite DB is created automatically at `backend/data/routeguard.db` on startup (excluded from Git via `.gitignore`).

### 2. Frontend Setup (React + Vite + Tailwind)

In a second terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

- Open `http://localhost:5173` in your browser.
- Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` to customize settings. **Never commit `.env` files or secrets.**

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_PATH` | `data/routeguard.db` | Local SQLite database file path |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `OSRM_BASE_URL` | `https://router.project-osrm.org` | OSRM routing endpoint |
| `NOMINATIM_BASE_URL` | `https://nominatim.openstreetmap.org` | Primary geocoding endpoint |
| `PHOTON_BASE_URL` | `https://photon.komoot.io` | Fallback geocoding endpoint |
| `NOMINATIM_USER_AGENT` | `RouteGuardAI-Prototype/0.1 (local-dev-demo)` | Required Nominatim User-Agent |
| `NOMINATIM_MIN_INTERVAL_SECONDS` | `1.1` | Rate-limit spacing for Nominatim requests |
| `GEOCODE_CACHE_TTL_SECONDS` | `600` | In-memory geocoding cache duration |
| `HTTP_TIMEOUT_SECONDS` | `12` | Upstream HTTP request timeout |
| `SEED_SIMULATED_DATA` | `true` | Set to `false` before first run for an empty DB |

No paid API keys, database credentials, or authentication secrets are required to run this prototype.

---

## Key API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, DB counts, upstream URLs, data honesty note |
| `GET` | `/api/geocode/search?q=...` | OpenStreetMap Nominatim place search (with Photon fallback) |
| `POST` | `/api/routes/analyze` | Fetch OSRM routes and score alternatives against SQLite reports |
| `POST` | `/api/assistant/chat` | Grounded rule-based Journey Assistant using route & DB context |
| `GET` | `/api/reports` | List road reports (`status`, `type`, `severity`, `include_simulated`) |
| `POST` | `/api/reports` | Submit a new user road report (`is_simulated = 0`) |
| `POST` | `/api/reports/check-duplicate` | Check similarity against existing active reports |
| `POST` | `/api/reports/{id}/verify` | Confirm/upvote an existing report |
| `PATCH` | `/api/reports/{id}/status` | Mark a report `active` or `resolved` |
| `DELETE` | `/api/reports/{id}` | Delete a report |
| `GET` | `/api/alerts` | Dashboard KPI summary, active alerts, and recently resolved entries |

---

## Current Limitations

- Public Nominatim and OSRM instances have rate limits and require internet access.
- Live traffic congestion, weather/flood sensors, speed cameras, and official municipal DOT feeds are not connected.
- The Journey Assistant uses deterministic rule-based matching rather than an external LLM API.
- Initial demo seed reports represent simulated Hyderabad corridor examples and are explicitly tagged as such.
- No user authentication or cloud database is configured in this prototype.

---

## Future Scope

- Self-hosted OSRM/Valhalla routing engine or commercial routing SLA.
- Live traffic probe speeds, official municipal closure feeds, and weather/flood sensor integration.
- Optional LLM-backed Journey Assistant with strict retrieval-augmented grounding (RAG) over verified incident data.
- User authentication, photo verification uploads, and scheduled report expiration.
- Deployment with PostgreSQL/PostGIS for scalable spatial indexing.
