from fastapi import APIRouter, HTTPException

from app.integrations.prometheus_client import (
    PrometheusClient,
    PrometheusClientError,
)

from app.engines.anomaly_engine import AnomalyEngine


router = APIRouter()


@router.get("/connection")
async def check_connection():

    try:

        client = PrometheusClient()

        result = await client.query("up")

        return {
            "connected": True,
            "targets": result,
        }

    except PrometheusClientError as exc:

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        )


@router.get("/metrics/{service_name}")
async def get_metrics(service_name: str):

    try:

        client = PrometheusClient()

        return await client.get_service_metrics(
            service_name
        )

    except PrometheusClientError as exc:

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        )


@router.get("/anomalies/{service_name}")
async def get_anomalies(service_name: str):

    try:

        client = PrometheusClient()

        metrics = await client.get_service_metrics(
            service_name
        )

        analysis = AnomalyEngine().analyze(metrics)

        return {
            "metrics": metrics,
            "analysis": analysis,
        }

    except PrometheusClientError as exc:

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        )