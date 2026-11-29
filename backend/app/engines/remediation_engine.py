import logging
from app.core.config import settings
from app.db.database import SessionLocal
from app.db.models import Incident, FlagChangeEvent
from app.integrations.flag_state_client import FlagStateClient, FlagStateError
from app.workers.monitoring_worker import add_event

logger = logging.getLogger(__name__)


class RemediationError(Exception):
    pass


class RemediationEngine:

    def __init__(self, flag_client: FlagStateClient = None):
        self.flag_client = flag_client or FlagStateClient()

    async def approve_and_execute(self, incident_id: int) -> dict:
        if not settings.ENABLE_ROLLBACK:
            raise RemediationError("Rollback is disabled")

        with SessionLocal() as db:
            incident = db.query(Incident).filter(Incident.id == incident_id).first()
            if not incident:
                raise RemediationError(f"Incident {incident_id} not found")

            if incident.status not in ("awaiting_approval", "open"):
                raise RemediationError(
                    f"Incident {incident_id} is not awaiting approval (current status: {incident.status})"
                )

            if not incident.remediation:
                raise RemediationError(
                    f"No remediation proposal found for incident {incident_id}"
                )

            remediation = incident.remediation
            flag_key = remediation.get("flag_key")
            expected_current = remediation.get("expected_current")
            restore_to = remediation.get("restore_to")

            if expected_current is None or restore_to is None:
                raise RemediationError("Invalid remediation proposal payload")

            # Safeguard: Verify flag state is still valid for rollback
            if incident.flag_change_id:
                latest_change = (
                    db.query(FlagChangeEvent)
                    .filter(FlagChangeEvent.flag_key == flag_key)
                    .order_by(FlagChangeEvent.observed_at.desc())
                    .first()
                )
                if latest_change and latest_change.id != incident.flag_change_id:
                    if latest_change.new_enabled == restore_to:
                        incident.status = "verifying_recovery"
                        add_event(
                            db,
                            incident.id,
                            "rollback_executed",
                            f"Flag {flag_key} already restored to {restore_to}. Monitoring service recovery.",
                            {
                                "flag_key": flag_key,
                                "expected_current": expected_current,
                                "restore_to": restore_to,
                                "verified_state": {"flag_key": flag_key, "enabled": restore_to},
                            },
                        )
                        db.commit()
                        logger.info("Remediation verified already restored for incident %s", incident.id)
                        return {
                            "incident_id": incident.id,
                            "status": "verifying_recovery",
                            "message": f"Flag {flag_key} already restored to {restore_to}. Monitoring service recovery.",
                        }
                    elif bool(latest_change.new_enabled) == bool(expected_current):
                        incident.flag_change_id = latest_change.id
                        db.commit()
                    else:
                        raise RemediationError(
                            "A newer flag change was observed after incident detection. "
                            "Rollback proposal is stale."
                        )

            try:
                verified = await self.flag_client.restore_enabled(
                    expected_current=expected_current,
                    previous_enabled=restore_to,
                )
            except FlagStateError as exc:
                raise RemediationError(str(exc)) from exc

            incident.status = "verifying_recovery"
            add_event(
                db,
                incident.id,
                "rollback_executed",
                f"Flag {flag_key} restored to {restore_to}. Monitoring service recovery.",
                {
                    "flag_key": flag_key,
                    "expected_current": expected_current,
                    "restore_to": restore_to,
                    "verified_state": verified,
                },
            )
            db.commit()

            logger.info("Remediation executed for incident %s", incident.id)

            return {
                "incident_id": incident.id,
                "status": "verifying_recovery",
                "message": "Flag restored. Monitoring service recovery.",
            }

    async def reject(self, incident_id: int) -> dict:
        with SessionLocal() as db:
            incident = db.query(Incident).filter(Incident.id == incident_id).first()
            if not incident:
                raise RemediationError(f"Incident {incident_id} not found")

            if incident.status not in ("awaiting_approval", "open"):
                raise RemediationError(
                    f"Incident {incident_id} cannot be rejected (status: {incident.status})"
                )

            incident.status = "rejected"
            add_event(
                db,
                incident.id,
                "rollback_rejected",
                "Rollback proposal was rejected by operator.",
                {},
            )
            db.commit()

            return {
                "incident_id": incident.id,
                "status": "rejected",
                "message": "Rollback proposal rejected.",
            }
