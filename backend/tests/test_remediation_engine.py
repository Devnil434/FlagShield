import asyncio
import pytest
from unittest.mock import AsyncMock

from app.core.config import settings
from app.db.database import SessionLocal
from app.db.models import Incident, FlagChangeEvent, IncidentEvent
from app.engines.remediation_engine import RemediationEngine, RemediationError
from app.integrations.flag_state_client import FlagStateError


def test_rollback_disabled(monkeypatch):
    monkeypatch.setattr(
        settings,
        "ENABLE_ROLLBACK",
        False,
    )
    with pytest.raises(RemediationError, match="Rollback is disabled"):
        asyncio.run(
            RemediationEngine().approve_and_execute(999999)
        )


def test_stale_flag_state(monkeypatch):
    monkeypatch.setattr(
        settings,
        "ENABLE_ROLLBACK",
        True,
    )

    with SessionLocal() as db:
        incident = Incident(
            service_name="Test Service",
            severity="critical",
            status="awaiting_approval",
            remediation={
                "flag_key": "test_stale_flag",
                "expected_current": True,
                "restore_to": False,
            },
        )
        db.add(incident)
        db.commit()
        db.refresh(incident)
        incident_id = incident.id

    try:
        mock_client = AsyncMock()
        mock_client.restore_enabled.side_effect = FlagStateError(
            "Feature state changed after incident detection. Rollback proposal is stale."
        )

        engine = RemediationEngine(flag_client=mock_client)
        with pytest.raises(RemediationError, match="stale"):
            asyncio.run(engine.approve_and_execute(incident_id))
    finally:
        with SessionLocal() as db:
            db.query(IncidentEvent).filter(IncidentEvent.incident_id == incident_id).delete()
            db.query(Incident).filter(Incident.id == incident_id).delete()
            db.commit()


def test_newer_flag_change_observed(monkeypatch):
    monkeypatch.setattr(
        settings,
        "ENABLE_ROLLBACK",
        True,
    )

    with SessionLocal() as db:
        change1 = FlagChangeEvent(
            flag_key="test_newer_flag",
            previous_enabled=False,
            new_enabled=True,
        )
        db.add(change1)
        db.commit()
        db.refresh(change1)

        incident = Incident(
            service_name="Test Service",
            severity="critical",
            status="awaiting_approval",
            flag_change_id=change1.id,
            remediation={
                "flag_key": "test_newer_flag",
                "expected_current": True,
                "restore_to": False,
            },
        )
        db.add(incident)
        db.commit()
        db.refresh(incident)
        incident_id = incident.id

        change2 = FlagChangeEvent(
            flag_key="test_newer_flag",
            previous_enabled=True,
            new_enabled=False,
        )
        db.add(change2)
        db.commit()
        db.refresh(change2)
        change1_id, change2_id = change1.id, change2.id

    try:
        mock_client = AsyncMock()
        engine = RemediationEngine(flag_client=mock_client)

        with pytest.raises(RemediationError, match="newer flag change was observed"):
            asyncio.run(engine.approve_and_execute(incident_id))
    finally:
        with SessionLocal() as db:
            db.query(Incident).filter(Incident.id == incident_id).delete()
            db.query(FlagChangeEvent).filter(FlagChangeEvent.id.in_([change1_id, change2_id])).delete()
            db.commit()
