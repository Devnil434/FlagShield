from datetime import timedelta, timezone
from app.engines.graph_engine import GraphEngine


def calculate_score(
    dependency_score: float,
    elapsed_seconds: float,
    anomaly_score: float,
    window_seconds: float = 300,
) -> float:
    if dependency_score <= 0 or elapsed_seconds < 0 or elapsed_seconds > window_seconds:
        return 0.0

    temporal_score = max(
        0.0,
        100.0 * (1.0 - (elapsed_seconds / window_seconds))
    )

    score = (
        (0.45 * dependency_score)
        + (0.35 * temporal_score)
        + (0.20 * anomaly_score)
    )

    return round(score, 2)


class CorrelationEngine:

    def __init__(self, db):
        self.db = db
        self.graph_engine = GraphEngine(db)

    def correlate(
        self,
        service_name: str,
        analysis: dict,
        changes: list,
        anomaly_started_at,
        window: int = 300,
    ):
        candidates = []

        for change in changes:
            # We are investigating releases where a feature flag was enabled
            if not change.new_enabled:
                continue

            project_id = getattr(change, "flagsmith_project_id", "1") or "1"
            blast = self.graph_engine.calculate_blast_radius(
                change.flag_key,
                project_id,
            )

            if not blast.get("mapped"):
                continue

            direct = [s["name"] for s in blast.get("direct_services", [])]
            indirect = [s["name"] for s in blast.get("indirect_services", [])]

            if service_name in direct:
                dependency_score = 100
            elif service_name in indirect:
                dependency_score = 70
            else:
                continue

            obs = change.observed_at
            if obs.tzinfo is None:
                obs = obs.replace(tzinfo=timezone.utc)
            anomaly_time = anomaly_started_at
            if anomaly_time.tzinfo is None:
                anomaly_time = anomaly_time.replace(tzinfo=timezone.utc)

            elapsed = (anomaly_time - obs).total_seconds()
            if -10 <= elapsed < 0:
                elapsed = 0.0
            elif elapsed < -10 or elapsed > window:
                continue

            anomaly_score = (
                100 if analysis.get("status") == "critical" else 50
            )

            score = calculate_score(
                dependency_score,
                elapsed,
                anomaly_score,
                window,
            )

            candidates.append({
                "change_id": change.id,
                "flag_key": change.flag_key,
                "score": score,
                "elapsed_seconds": elapsed,
                "dependency_score": dependency_score,
                "previous_enabled": change.previous_enabled,
                "new_enabled": change.new_enabled,
                "blast_radius": blast,
            })

        candidates.sort(
            key=lambda item: item["score"],
            reverse=True,
        )

        return {
            "best_candidate": (
                candidates[0] if candidates else None
            ),
            "candidates": candidates,
        }
