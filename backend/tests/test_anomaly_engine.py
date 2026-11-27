from app.engines.anomaly_engine import AnomalyEngine


def test_healthy_service():
    result = AnomalyEngine().analyze({
        "service": "Payment Service",
        "telemetry_available": True,
        "request_count": 100,
        "error_rate": 0.01,
        "p95_latency_seconds": 0.15,
    })
    assert result["status"] == "healthy"
    assert result["health_risk"] == 0


def test_critical_service():
    result = AnomalyEngine().analyze({
        "service": "Payment Service",
        "telemetry_available": True,
        "request_count": 100,
        "error_rate": 0.35,
        "p95_latency_seconds": 1.2,
    })
    assert result["status"] == "critical"
    assert result["health_risk"] == 100
    assert len(result["anomalies"]) == 2


def test_missing_telemetry():
    result = AnomalyEngine().analyze({
        "service": "Payment Service",
        "telemetry_available": False,
        "request_count": None,
        "error_rate": None,
        "p95_latency_seconds": None,
    })
    assert result["status"] == "unknown"
    assert result["health_risk"] is None
    assert result["anomalies"] == []
