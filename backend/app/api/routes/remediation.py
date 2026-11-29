import secrets
from fastapi import APIRouter, Header, HTTPException, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.db.models import Incident
from app.engines.remediation_engine import RemediationEngine, RemediationError
from app.workers.monitoring_worker import add_event

router = APIRouter()


def require_approval_key(
    x_approval_key: str = Header(default="", alias="X-Approval-Key"),
):
    key = (x_approval_key or "").strip().strip('"').strip("'")
    expected = (settings.REMEDIATION_APPROVAL_KEY or "").strip().strip('"').strip("'")

    if not expected or not secrets.compare_digest(key, expected):
        raise HTTPException(
            status_code=403,
            detail="Invalid or missing remediation approval key",
        )
    return key


@router.post("/{incident_id}/approve")
async def approve_remediation(
    incident_id: int,
    approval_key: str = Depends(require_approval_key),
):
    try:
        return await RemediationEngine().approve_and_execute(incident_id)
    except RemediationError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )


@router.post("/{incident_id}/reject")
async def reject_remediation(
    incident_id: int,
    approval_key: str = Depends(require_approval_key),
):
    try:
        return await RemediationEngine().reject(incident_id)
    except RemediationError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )
