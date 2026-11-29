from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import (
    Service,
    ServiceDependency,
    FlagMapping,
    Incident,
    FlagChangeEvent,
)
from app.api.routes.incidents import (
    serialize_incident,
    serialize_flag_change,
    timestamp,
)

router = APIRouter()


@router.get("/")
def get_overview(
    db: Session = Depends(get_db),
):
    services = db.query(Service).count()
    dependencies = db.query(ServiceDependency).count()
    mapped_flags = (
        db.query(FlagMapping.flag_key, FlagMapping.flagsmith_project_id)
        .distinct()
        .count()
    )

    active_incidents = (
        db.query(Incident)
        .filter(Incident.status.in_(["open", "awaiting_approval", "executing", "verifying_recovery"]))
        .count()
    )
    pending_approvals = (
        db.query(Incident)
        .filter(Incident.status == "awaiting_approval")
        .count()
    )
    resolved_incidents = (
        db.query(Incident)
        .filter(Incident.status == "resolved")
        .count()
    )

    recent_incidents = [
        serialize_incident(incident)
        for incident in (
            db.query(Incident)
            .order_by(Incident.created_at.desc())
            .limit(5)
            .all()
        )
    ]

    recent_changes = [
        serialize_flag_change(change)
        for change in (
            db.query(FlagChangeEvent)
            .order_by(FlagChangeEvent.observed_at.desc(), FlagChangeEvent.id.desc())
            .limit(5)
            .all()
        )
    ]

    return {
        "services": services,
        "dependencies": dependencies,
        "mapped_flags": mapped_flags,
        "active_incidents": active_incidents,
        "pending_approvals": pending_approvals,
        "resolved_incidents": resolved_incidents,
        "recent_incidents": recent_incidents,
        "recent_changes": recent_changes,
    }
