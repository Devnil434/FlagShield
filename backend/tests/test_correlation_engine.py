from app.engines.correlation_engine import calculate_score


def test_direct_recent_critical_anomaly():
    score = calculate_score(
        dependency_score=100,
        elapsed_seconds=30,
        anomaly_score=100,
    )
    assert score == 96.5


def test_unrelated_flag():
    score = calculate_score(
        dependency_score=0,
        elapsed_seconds=10,
        anomaly_score=100,
    )
    assert score == 0


def test_old_flag_change():
    score = calculate_score(
        dependency_score=100,
        elapsed_seconds=600,
        anomaly_score=100,
    )
    assert score == 0


def test_future_flag_change():
    score = calculate_score(
        dependency_score=100,
        elapsed_seconds=-10,
        anomaly_score=100,
    )
    assert score == 0


def test_indirect_degraded_anomaly():
    # D = 70, T = 100 * (1 - 60/300) = 80, A = 50
    # 0.45*70 + 0.35*80 + 0.20*50 = 31.5 + 28.0 + 10.0 = 69.5
    score = calculate_score(
        dependency_score=70,
        elapsed_seconds=60,
        anomaly_score=50,
    )
    assert score == 69.5
