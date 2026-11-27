class RiskEngine:

    CRITICALITY_SCORES = {
        "low": 25,
        "medium": 50,
        "high": 75,
        "critical": 100,
    }

    WEIGHTS = {
        "criticality": 0.35,
        "blast_radius": 0.30,
        "rollout": 0.20,
        "runtime_health": 0.15,
    }

    @staticmethod
    def classify(score: float) -> str:

        if score >= 80:
            return "critical"

        if score >= 60:
            return "high"

        if score >= 30:
            return "medium"

        return "low"

    def calculate(
        self,
        blast_radius: dict,
        rollout_percentage: float,
        runtime_health_risk: float | None = None,
    ):

        if not 0 <= rollout_percentage <= 100:
            raise ValueError("Invalid rollout percentage")

        if not blast_radius["mapped"]:
            return {
                "status": "unmapped",
                "risk_score": None,
                "risk_level": "unknown",
                "message": "No service mappings exist for this flag.",
            }

        affected = blast_radius["affected_services"]

        criticality = max(
            (
                self.CRITICALITY_SCORES.get(
                    service["criticality"], 100
                )
                for service in affected
            ),
            default=0,
        )

        telemetry_available = runtime_health_risk is not None

        # Missing telemetry is not treated as healthy.
        health = (
            runtime_health_risk
            if telemetry_available
            else 50
        )

        health = max(0, min(100, health))

        components = {
            "criticality": criticality,
            "blast_radius": blast_radius[
                "blast_radius_percentage"
            ],
            "rollout": rollout_percentage,
            "runtime_health": health,
        }

        contributions = {
            key: round(value * self.WEIGHTS[key], 2)
            for key, value in components.items()
        }

        score = round(sum(contributions.values()), 2)

        level = self.classify(score)

        recommendations = []

        if criticality == 100:
            recommendations.append(
                "Review critical service dependencies."
            )

        if rollout_percentage > 25:
            recommendations.append(
                "Consider starting with a smaller rollout."
            )

        if not telemetry_available:
            recommendations.append(
                "Runtime telemetry is unavailable. "
                "Risk estimate is provisional."
            )

        elif health >= 50:
            recommendations.append(
                "Investigate existing service health anomalies."
            )

        if level in ("high", "critical"):
            recommendations.append(
                "Require manual review before release."
            )

        return {
            "status": "calculated",
            "risk_score": score,
            "risk_level": level,
            "telemetry_available": telemetry_available,
            "provisional": not telemetry_available,
            "components": components,
            "contributions": contributions,
            "recommendations": recommendations,
        }