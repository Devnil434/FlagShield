import asyncio
from datetime import datetime, timezone, timedelta
import logging

from app.core.config import settings
from app.db.database import SessionLocal
from app.db.models import FlagChangeEvent, Incident, IncidentEvent
from app.engines.anomaly_engine import AnomalyEngine
from app.engines.correlation_engine import CorrelationEngine
from app.integrations.flag_state_client import FlagStateClient
from app.integrations.prometheus_client import PrometheusClient

logger = logging.getLogger("flagshield.worker")


def add_event(
    db,
    incident_id: int,
    event_type: str,
    message: str,
    details: dict = None,
):
    event = IncidentEvent(
        incident_id=incident_id,
        event_type=event_type,
        message=message,
        details=details or {},
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


class MonitoringWorker:

    def __init__(self):
        self.last_flag_enabled = None
        self.good_samples = 0
        self.bad_samples = 0
        self.anomaly_started_at = None
        self.active_incident_id = None
        self.flag_client = FlagStateClient()
        self.prometheus_client = PrometheusClient()
        self.anomaly_engine = AnomalyEngine()

    async def watch_flag(self):
        state = await self.flag_client.get_state()
        current_enabled = state.get("enabled")

        if self.last_flag_enabled is None:
            self.last_flag_enabled = current_enabled
            return

        if current_enabled != self.last_flag_enabled:
            logger.info(
                "Flag %s changed: %s -> %s",
                settings.MONITORED_FLAG_KEY,
                self.last_flag_enabled,
                current_enabled,
            )
            with SessionLocal() as db:
                event = FlagChangeEvent(
                    flag_key=settings.MONITORED_FLAG_KEY,
                    previous_enabled=self.last_flag_enabled,
                    new_enabled=current_enabled,
                    observed_at=datetime.now(timezone.utc),
                )
                db.add(event)
                db.commit()

            self.last_flag_enabled = current_enabled

    async def watch_health(self):
        # Sync active_incident_id with current database state
        with SessionLocal() as db:
            if self.active_incident_id is not None:
                inc = db.query(Incident).filter(Incident.id == self.active_incident_id).first()
                if not inc or inc.status in ("resolved", "rejected"):
                    self.active_incident_id = None

            if self.active_incident_id is None:
                active_inc = (
                    db.query(Incident)
                    .filter(Incident.status.in_(["awaiting_approval", "open", "verifying_recovery"]))
                    .order_by(Incident.id.desc())
                    .first()
                )
                if active_inc:
                    self.active_incident_id = active_inc.id

        metrics = await self.prometheus_client.get_service_metrics(
            settings.MONITORED_SERVICE,
            window_minutes=settings.METRICS_WINDOW_MINUTES,
        )

        analysis = self.anomaly_engine.analyze(metrics)
        status = analysis.get("status")

        if status in ("critical", "degraded"):
            self.good_samples = 0
            self.bad_samples += 1

            if self.bad_samples == 1:
                self.anomaly_started_at = datetime.now(timezone.utc)

            if (
                self.bad_samples >= settings.ANOMALY_CONFIRMATIONS
                and self.active_incident_id is None
            ):
                with SessionLocal() as db:
                    cutoff = datetime.now(timezone.utc).replace(
                        tzinfo=None
                    ) - timedelta(seconds=settings.CORRELATION_WINDOW_SECONDS)
                    changes = (
                        db.query(FlagChangeEvent)
                        .filter(FlagChangeEvent.observed_at >= cutoff)
                        .order_by(FlagChangeEvent.observed_at.desc())
                        .all()
                    )
                    window_to_use = settings.CORRELATION_WINDOW_SECONDS
                    if not changes:
                        # Fallback to recent flag changes within 1 hour for demo tolerance
                        changes = (
                            db.query(FlagChangeEvent)
                            .order_by(FlagChangeEvent.observed_at.desc())
                            .limit(5)
                            .all()
                        )
                        window_to_use = max(settings.CORRELATION_WINDOW_SECONDS, 3600)

                    correlation = CorrelationEngine(db).correlate(
                        service_name=settings.MONITORED_SERVICE,
                        analysis=analysis,
                        changes=changes,
                        anomaly_started_at=(
                            self.anomaly_started_at or datetime.now(timezone.utc)
                        ),
                        window=window_to_use,
                    )

                    candidate = correlation.get("best_candidate")
                    remediation = None
                    correlation_score = None
                    flag_change_id = None

                    if candidate:
                        correlation_score = candidate.get("score")
                        flag_change_id = candidate.get("change_id")

                        # Minimum rollback association score 70/100
                        if correlation_score and correlation_score >= 70:
                            remediation = {
                                "action": "restore_enabled",
                                "flag_key": candidate["flag_key"],
                                "expected_current": candidate["new_enabled"],
                                "restore_to": candidate["previous_enabled"],
                                "confidence_score": correlation_score,
                                "requires_approval": True,
                            }

                    incident = Incident(
                        service_name=settings.MONITORED_SERVICE,
                        severity=status,
                        status="awaiting_approval" if remediation else "open",
                        flag_change_id=flag_change_id,
                        correlation_score=correlation_score,
                        evidence={
                            "metrics": metrics,
                            "analysis": analysis,
                            "correlation": correlation,
                        },
                        remediation=remediation,
                        created_at=datetime.now(timezone.utc),
                    )
                    db.add(incident)
                    db.commit()
                    db.refresh(incident)

                    self.active_incident_id = incident.id

                    add_event(
                        db,
                        incident.id,
                        "incident_created",
                        f"Anomaly detected on {settings.MONITORED_SERVICE} ({status}).",
                        analysis,
                    )

                    if candidate:
                        add_event(
                            db,
                            incident.id,
                            "flag_correlated",
                            "Recent feature flag change associated.",
                            candidate,
                        )

                    if remediation:
                        add_event(
                            db,
                            incident.id,
                            "rollback_proposed",
                            "Rollback requires human approval.",
                            remediation,
                        )

                    logger.warning(
                        "Incident created: %s",
                        incident.id,
                    )

        elif status == "healthy":
            with SessionLocal() as db:
                target_incident = None
                if self.active_incident_id is not None:
                    target_incident = (
                        db.query(Incident)
                        .filter(Incident.id == self.active_incident_id)
                        .first()
                    )
                if not target_incident:
                    target_incident = (
                        db.query(Incident)
                        .filter(Incident.status.in_(["verifying_recovery", "awaiting_approval", "open"]))
                        .order_by(Incident.id.desc())
                        .first()
                    )
                    if target_incident:
                        self.active_incident_id = target_incident.id

                if target_incident and target_incident.status in (
                    "verifying_recovery",
                    "open",
                    "awaiting_approval",
                ):
                    self.good_samples += 1
                    logger.info(
                        "Recovery verification sample %s/%s for incident %s",
                        self.good_samples,
                        settings.RECOVERY_CONFIRMATIONS,
                        target_incident.id,
                    )
                    if self.good_samples >= settings.RECOVERY_CONFIRMATIONS:
                        target_incident.status = "resolved"
                        target_incident.resolved_at = datetime.now(timezone.utc)
                        db.commit()

                        add_event(
                            db,
                            target_incident.id,
                            "incident_resolved",
                            "Service health recovered.",
                            {"recovered_at": datetime.now(timezone.utc).isoformat()},
                        )
                        logger.info("Incident %s resolved", target_incident.id)

                        self.active_incident_id = None
                        self.bad_samples = 0
                        self.good_samples = 0
                        self.anomaly_started_at = None

    async def run(self):
        logger.info("Monitoring worker started")
        while True:
            try:
                await self.watch_flag()
            except Exception:
                logger.exception("Flag monitoring failed")

            try:
                await self.watch_health()
            except Exception:
                self.good_samples = 0
                self.bad_samples = 0
                self.anomaly_started_at = None
                logger.exception("Health monitoring failed")

            await asyncio.sleep(
                settings.MONITOR_INTERVAL_SECONDS
            )
