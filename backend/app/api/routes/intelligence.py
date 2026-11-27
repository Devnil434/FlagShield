import asyncio

from fastapi import APIRouter, Depends

from sqlalchemy.orm import Session

from app.db.database import get_db

from app.engines.graph_engine import GraphEngine

from app.engines.risk_engine import RiskEngine

from app.engines.anomaly_engine import AnomalyEngine

from app.integrations.prometheus_client import (
    PrometheusClient,
    PrometheusClientError,
)

from app.schemas.intelligence import (
    RiskSimulationRequest,
)


router = APIRouter()


@router.get("/graph")
def get_dependency_graph(
    db: Session = Depends(get_db),
):

    return GraphEngine(db).get_graph_data()


@router.get("/blast-radius/{flag_key}")
def get_blast_radius(
    flag_key: str,
    project_id: str,
    db: Session = Depends(get_db),
):

    return GraphEngine(db).calculate_blast_radius(
        flag_key=flag_key,
        project_id=project_id,
    )


@router.post("/simulate")
async def simulate_release(
    payload: RiskSimulationRequest,
    db: Session = Depends(get_db),
):

    graph_engine = GraphEngine(db)

    blast_radius = graph_engine.calculate_blast_radius(
        flag_key=payload.flag_key,
        project_id=payload.project_id,
    )

    prometheus = PrometheusClient()

    anomaly_engine = AnomalyEngine()

    async def inspect_service(service):

        try:

            metrics = await prometheus.get_service_metrics(
                service["name"]
            )

            return anomaly_engine.analyze(metrics)

        except PrometheusClientError:

            return {
                "service": service["name"],
                "status": "unknown",
                "health_risk": None,
                "anomalies": [],
            }

    health_results = await asyncio.gather(
        *[
            inspect_service(service)
            for service in blast_radius[
                "affected_services"
            ]
        ]
    )

    known_scores = [
        result["health_risk"]
        for result in health_results
        if result["health_risk"] is not None
    ]

    total = len(health_results)

    coverage = (
        len(known_scores) / total * 100
        if total else 0
    )

    # Preserve known severe anomalies while accounting
    # for incomplete telemetry coverage.
    if not known_scores:

        runtime_health_risk = None

    elif len(known_scores) < total:

        runtime_health_risk = max(
            max(known_scores), 50
        )

    else:

        runtime_health_risk = max(known_scores)

    risk = RiskEngine().calculate(
        blast_radius=blast_radius,
        rollout_percentage=payload.rollout_percentage,
        runtime_health_risk=runtime_health_risk,
    )

    risk["telemetry_coverage_percentage"] = round(
        coverage, 2
    )

    if coverage < 100:

        risk["provisional"] = True

        risk.setdefault(
            "recommendations", []
        ).append(
            "Some affected services lack runtime telemetry."
        )

    return {
        "flag_key": payload.flag_key,
        "project_id": payload.project_id,
        "rollout_percentage": payload.rollout_percentage,
        "blast_radius": blast_radius,
        "risk": risk,
        "service_health": health_results,
    }