import asyncio
import pytest
from unittest.mock import AsyncMock

from app.core.config import settings
from app.db.database import SessionLocal
from app.db.models import Incident, FlagChangeEvent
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
            RemediationEngine().approve_and_execute(1)
        )


def test_stale_flag_state(monkeypatch):
    monkeypatch.setattr(
        settings,
        "ENABLE_ROLLBACK",
        True,
    )

    with SessionLocal() as db:
        incident = Incident(
            service_name="Payment Service",
            severity="critical",
            status="awaiting_approval",
            remediation={
                "flag_key": "new_payment_engine",
                "expected_current": True,
                "restore_to": False,
            },
        )
        db.add(incident)
        db.commit()
        db.refresh(incident)
        incident_id = incident.id

    mock_client = AsyncMock()
    mock_client.restore_enabled.side_effect = FlagStateError(
        "Feature state changed after incident detection. Rollback proposal is stale."
    )

    engine = RemediationEngine(flag_client=mock_client)
    with pytest.raises(RemediationError, match="stale"):
        asyncio.run(engine.approve_and_execute(incident_id))


def test_newer_flag_change_observed(monkeypatch):
    monkeypatch.setattr(
        settings,
        "ENABLE_ROLLBACK",
        True,
    )

    with SessionLocal() as db:
        change1 = FlagChangeEvent(
            flag_key="new_payment_engine",
            previous_enabled=False,
            new_enabled=True,
        )
        db.add(change1)
        db.commit()
        db.refresh(change1)

        incident = Incident(
            service_name="Payment Service",
            severity="critical",
            status="awaiting_approval",
            flag_change_id=change1.id,
            remediation={
                "flag_key": "new_payment_engine",
                "expected_current": True,
                "restore_to": False,
            },
        )
        db.add(incident)
        db.commit()
        db.refresh(incident)
        incident_id = incident.id

        change2 = FlagChangeEvent(
            flag_key="new_payment_engine",
            previous_enabled=True,
            new_enabled=False,
        )
        db.add(change2)
        db.commit()

    mock_client = AsyncMock()
    engine = RemediationEngine(flag_client=mock_client)

    with pytest.raises(RemediationError, match="newer flag change was observed"):
        asyncio.run(engine.approve_and_execute(incident_id))
