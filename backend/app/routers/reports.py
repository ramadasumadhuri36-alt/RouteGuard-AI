from datetime import datetime, timezone
import sqlite3
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from app.database import db_session
from app.schemas import (
    DuplicateCheckRequest,
    DuplicateCheckResponse,
    ReportCreate,
    ReportCreateResponse,
    ReportOut,
    ReportStatus,
    ReportStatusUpdate,
    ReportType,
    Severity,
)
from app.services.duplicate_detection import find_duplicate_candidates
from app.services.scoring_config import DEFAULT_SCORING_CONFIG

router = APIRouter(prefix="/api/reports", tags=["reports"])


def row_to_report(row: sqlite3.Row) -> ReportOut:
    keys = row.keys()
    return ReportOut(
        id=row["id"],
        title=row["title"],
        description=row["description"],
        report_type=row["report_type"],
        severity=row["severity"],
        status=row["status"],
        latitude=row["latitude"],
        longitude=row["longitude"],
        road_name=row["road_name"],
        radius_meters=row["radius_meters"],
        confirmations=row["confirmations"],
        source=row["source"],
        is_simulated=bool(row["is_simulated"]),
        is_duplicate=bool(row["is_duplicate"]) if "is_duplicate" in keys else False,
        duplicate_of_id=row["duplicate_of_id"] if "duplicate_of_id" in keys else None,
        duplicate_similarity=row["duplicate_similarity"] if "duplicate_similarity" in keys else None,
        duplicate_reason=row["duplicate_reason"] if "duplicate_reason" in keys and row["duplicate_reason"] else "",
        reported_by=row["reported_by"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("", response_model=list[ReportOut])
def list_reports(
    status_filter: Optional[ReportStatus] = Query(default=None, alias="status"),
    report_type: Optional[ReportType] = Query(default=None, alias="type"),
    severity: Optional[Severity] = Query(default=None),
    include_simulated: bool = Query(default=True),
) -> list[ReportOut]:
    clauses: list[str] = []
    params: list = []

    if status_filter:
        clauses.append("status = ?")
        params.append(status_filter)
    if report_type:
        clauses.append("report_type = ?")
        params.append(report_type)
    if severity:
        clauses.append("severity = ?")
        params.append(severity)
    if not include_simulated:
        clauses.append("is_simulated = 0")

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT * FROM road_reports
        {where_sql}
        ORDER BY
            CASE status WHEN 'active' THEN 0 ELSE 1 END,
            CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
            datetime(created_at) DESC
    """
    with db_session() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [row_to_report(r) for r in rows]


@router.post("/check-duplicate", response_model=DuplicateCheckResponse)
def check_duplicate_report(payload: DuplicateCheckRequest) -> DuplicateCheckResponse:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM road_reports WHERE status = 'active' AND is_duplicate = 0"
        ).fetchall()
    existing_reports = [row_to_report(r) for r in rows]
    matches = find_duplicate_candidates(
        latitude=payload.latitude,
        longitude=payload.longitude,
        report_type=payload.report_type,
        title=payload.title,
        road_name=payload.road_name,
        existing_reports=existing_reports,
    )
    return DuplicateCheckResponse(
        is_potential_duplicate=len(matches) > 0,
        matches=matches[:5],
        thresholds={
            "distance_meters": DEFAULT_SCORING_CONFIG.duplicate_distance_meters,
            "time_window_hours": DEFAULT_SCORING_CONFIG.duplicate_time_window_hours,
            "min_similarity": DEFAULT_SCORING_CONFIG.duplicate_min_similarity,
        },
    )


@router.post("", response_model=ReportCreateResponse, status_code=status.HTTP_201_CREATED)
def create_report(payload: ReportCreate) -> ReportCreateResponse:
    now_dt = datetime.now(timezone.utc)
    now = now_dt.isoformat()
    with db_session() as conn:
        active_rows = conn.execute(
            "SELECT * FROM road_reports WHERE status = 'active' AND is_duplicate = 0"
        ).fetchall()
        existing_reports = [row_to_report(r) for r in active_rows]
        matches = find_duplicate_candidates(
            latitude=payload.latitude,
            longitude=payload.longitude,
            report_type=payload.report_type,
            title=payload.title,
            road_name=payload.road_name,
            submitted_at=now_dt,
            existing_reports=existing_reports,
        )

        is_dup = 1 if matches else 0
        dup_of_id = matches[0].report.id if matches else None
        dup_sim = matches[0].similarity_score if matches else None
        dup_reason = matches[0].reason if matches else ""

        cursor = conn.execute(
            """
            INSERT INTO road_reports (
                title, description, report_type, severity, status,
                latitude, longitude, road_name, radius_meters, confirmations,
                source, is_simulated, is_duplicate, duplicate_of_id, duplicate_similarity,
                duplicate_reason, reported_by, created_at, updated_at
            ) VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, 1, 'user_reported', 0, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.description.strip(),
                payload.report_type,
                payload.severity,
                payload.latitude,
                payload.longitude,
                payload.road_name.strip(),
                payload.radius_meters,
                is_dup,
                dup_of_id,
                dup_sim,
                dup_reason,
                payload.reported_by.strip(),
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM road_reports WHERE id = ?", (cursor.lastrowid,)).fetchone()
    base = row_to_report(row)
    return ReportCreateResponse(**base.model_dump(), duplicate_matches=matches[:3])


@router.post("/{report_id}/verify", response_model=ReportOut)
def verify_report(report_id: int) -> ReportOut:
    now = datetime.now(timezone.utc).isoformat()
    with db_session() as conn:
        existing = conn.execute("SELECT * FROM road_reports WHERE id = ?", (report_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Road report not found.")
        conn.execute(
            "UPDATE road_reports SET confirmations = confirmations + 1, updated_at = ? WHERE id = ?",
            (now, report_id),
        )
        updated = conn.execute("SELECT * FROM road_reports WHERE id = ?", (report_id,)).fetchone()
    return row_to_report(updated)


@router.patch("/{report_id}/status", response_model=ReportOut)
def update_report_status(report_id: int, payload: ReportStatusUpdate) -> ReportOut:
    now = datetime.now(timezone.utc).isoformat()
    with db_session() as conn:
        existing = conn.execute("SELECT * FROM road_reports WHERE id = ?", (report_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Road report not found.")
        conn.execute(
            "UPDATE road_reports SET status = ?, updated_at = ? WHERE id = ?",
            (payload.status, now, report_id),
        )
        updated = conn.execute("SELECT * FROM road_reports WHERE id = ?", (report_id,)).fetchone()
    return row_to_report(updated)


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(report_id: int) -> None:
    with db_session() as conn:
        cursor = conn.execute("DELETE FROM road_reports WHERE id = ?", (report_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Road report not found.")
