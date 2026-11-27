from app.core.config import settings


class AnomalyEngine:

    def analyze(self, metrics: dict):

        if not metrics["telemetry_available"]:

            return {
                "service": metrics["service"],
                "status": "unknown",
                "health_risk": None,
                "anomalies": [],
                "reason": "Telemetry unavailable",
            }

        if metrics["request_count"] < settings.MIN_REQUESTS:

            return {
                "service": metrics["service"],
                "status": "insufficient_data",
                "health_risk": None,
                "anomalies": [],
                "reason": "Insufficient request volume",
            }

        anomalies = []

        error_rate = metrics["error_rate"]

        latency = metrics["p95_latency_seconds"]

        if error_rate >= settings.ERROR_RATE_THRESHOLD:

            anomalies.append({
                "type": "high_error_rate",
                "observed": error_rate,
                "threshold": settings.ERROR_RATE_THRESHOLD,
                "severity": (
                    "critical"
                    if error_rate >= 0.20
                    else "warning"
                ),
                "message": "HTTP error rate exceeds threshold",
            })

        if latency >= settings.LATENCY_P95_THRESHOLD_SECONDS:

            anomalies.append({
                "type": "high_latency",
                "observed": latency,
                "threshold": (
                    settings.LATENCY_P95_THRESHOLD_SECONDS
                ),
                "severity": (
                    "critical"
                    if latency >= 1.0
                    else "warning"
                ),
                "message": "P95 latency exceeds threshold",
            })

        health_risk = 0

        for anomaly in anomalies:

            health_risk += (
                50
                if anomaly["severity"] == "critical"
                else 25
            )

        health_risk = min(100, health_risk)

        if any(
            anomaly["severity"] == "critical"
            for anomaly in anomalies
        ):
            status = "critical"

        elif anomalies:
            status = "degraded"

        else:
            status = "healthy"

        return {
            "service": metrics["service"],
            "status": status,
            "health_risk": health_risk,
            "anomalies": anomalies,
        }