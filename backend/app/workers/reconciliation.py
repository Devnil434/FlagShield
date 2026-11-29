from app.db.database import SessionLocal
from app.db.models import Incident, IncidentEvent


def reconcile_interrupted_operations():
    with SessionLocal() as db:
        incidents = db.query(Incident).filter(
            Incident.status == "executing"
        ).all()

        for incident in incidents:
            incident.status = "rollback_failed"
            db.add(
                IncidentEvent(
                    incident_id=incident.id,
                    event_type="reconciliation_required",
                    message=(
                        "Backend restarted during remediation. "
                        "Inspect the actual Flagsmith state."
                    ),
                    details={
                        "outcome": "uncertain"
                    },
                )
            )

        db.commit()
