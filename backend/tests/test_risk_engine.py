from app.engines.risk_engine import RiskEngine


def test_risk_calculation():
    blast_radius = {
        "mapped": True,
        "affected_services": [
            {"criticality": "critical"},
        ],
        "blast_radius_percentage": 40,
    }
    result = RiskEngine().calculate(
        blast_radius=blast_radius,
        rollout_percentage=25,
        runtime_health_risk=0,
    )
    assert result["risk_score"] == 52
    assert result["risk_level"] == "medium"
    assert result["provisional"] is False


def test_missing_telemetry():
    blast_radius = {
        "mapped": True,
        "affected_services": [
            {"criticality": "critical"},
        ],
        "blast_radius_percentage": 40,
    }
    result = RiskEngine().calculate(
        blast_radius=blast_radius,
        rollout_percentage=25,
        runtime_health_risk=None,
    )
    assert result["risk_score"] == 59.5
    assert result["risk_level"] == "medium"
    assert result["provisional"] is True


def test_unmapped_flag():
    blast_radius = {
        "mapped": False,
        "affected_services": [],
        "blast_radius_percentage": 0,
    }
    result = RiskEngine().calculate(
        blast_radius=blast_radius,
        rollout_percentage=25,
    )
    assert result["status"] == "unmapped"
    assert result["risk_score"] is None
    assert result["risk_level"] == "unknown"
