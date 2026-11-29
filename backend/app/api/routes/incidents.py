from datetime import timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Incident, IncidentEvent, FlagChangeEvent

router = APIRouter()


def timestamp(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc).isoformat()
    return value.isoformat()


def serialize_incident(item: Incident) -> dict:
    return {
        "id": item.id,
        "title": f"{item.service_name} performance anomaly",
        "service_name": item.service_name,
        "severity": item.severity,
        "status": item.status,
        "correlation_score": item.correlation_score,
        "remediation": item.remediation,
        "evidence": item.evidence or {},
        "created_at": timestamp(item.created_at),
        "resolved_at": timestamp(item.resolved_at),
    }


def serialize_flag_change(item: FlagChangeEvent) -> dict:
    return {
        "id": item.id,
        "flag_key": item.flag_key,
        "previous_enabled": item.previous_enabled,
        "new_enabled": item.new_enabled,
        "observed_at": timestamp(item.observed_at),
    }


@router.get("/")
def list_incidents(db: Session = Depends(get_db)):
    incidents = (
        db.query(Incident)
        .order_by(Incident.created_at.desc())
        .all()
    )
    return [serialize_incident(inc) for inc in incidents]


@router.get("/flag-changes")
def list_flag_changes(db: Session = Depends(get_db)):
    changes = (
        db.query(FlagChangeEvent)
        .order_by(FlagChangeEvent.observed_at.desc())
        .all()
    )
    return [serialize_flag_change(c) for c in changes]


@router.get("/{incident_id}")
def get_incident(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(
            status_code=404,
            detail=f"Incident {incident_id} not found",
        )

    timeline_events = (
        db.query(IncidentEvent)
        .filter(IncidentEvent.incident_id == incident_id)
        .order_by(IncidentEvent.created_at.asc())
        .all()
    )

    data = serialize_incident(incident)
    data["timeline"] = [
        {
            "id": event.id,
            "event_type": event.event_type,
            "message": event.message,
            "details": event.details or {},
            "created_at": timestamp(event.created_at),
        }
        for event in timeline_events
    ]

    return data
