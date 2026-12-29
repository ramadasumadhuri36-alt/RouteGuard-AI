from fastapi import APIRouter

from app.database import db_session
from app.routers.reports import row_to_report
from app.schemas import AssistantChatRequest, AssistantChatResponse
from app.services.assistant import answer_journey_question

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_assistant(payload: AssistantChatRequest) -> AssistantChatResponse:
    """
    Answer user questions strictly from analyzed route options and live SQLite road reports.
    Uses a clearly labeled deterministic rule-based engine when no external AI API is configured.
    """
    with db_session() as conn:
        if payload.include_simulated:
            rows = conn.execute("SELECT * FROM road_reports ORDER BY id DESC").fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM road_reports WHERE is_simulated = 0 ORDER BY id DESC"
            ).fetchall()
        db_reports = [row_to_report(r) for r in rows]

    return answer_journey_question(payload, db_reports)
