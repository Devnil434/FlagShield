import json
import math

import httpx

from app.core.config import settings


class PrometheusClientError(Exception):
    pass


class PrometheusClient:

    def __init__(self):

        self.base_url = (
            settings.PROMETHEUS_BASE_URL.rstrip("/")
        )

    async def query(self, expression: str):

        try:

            async with httpx.AsyncClient(
                timeout=10.0
            ) as client:

                response = await client.get(
                    f"{self.base_url}/api/v1/query",
                    params={"query": expression},
                )

                response.raise_for_status()

                payload = response.json()

                if payload.get("status") != "success":
                    raise PrometheusClientError(
                        "Prometheus query failed"
                    )

                return payload["data"]["result"]

        except (
            httpx.HTTPError,
            ValueError,
            KeyError,
        ) as exc:

            raise PrometheusClientError(
                "Unable to retrieve Prometheus metrics"
            ) from exc

    async def scalar(self, expression: str):

        results = await self.query(expression)

        if not results:
            return None

        value = float(results[0]["value"][1])

        return value if math.isfinite(value) else None

    async def get_service_metrics(
        self,
        service: str,
        window_minutes: int | None = None,
    ):

        # JSON quoting safely escapes label values.
        label = json.dumps(service)

        window = (
            window_minutes
            if window_minutes is not None
            else settings.METRICS_WINDOW_MINUTES
        )

        requests = (
            "flagshield_http_requests_total"
        )

        selector = f"service={label}"

        total_rate_query = (
            f"sum(rate({requests}"
            f"{{{selector}}}[{window}m]))"
        )

        errors_query = (
            f"sum(rate({requests}"
            f'{{{selector},status=~"5.."}}'
            f"[{window}m]))"
        )

        count_query = (
            f"sum(increase({requests}"
            f"{{{selector}}}[{window}m]))"
        )

        latency_query = (
            "histogram_quantile(0.95, "
            "sum by (le) (rate("
            "flagshield_http_request_duration_seconds_bucket"
            f"{{{selector}}}[{window}m])))"
        )

        request_rate = await self.scalar(
            total_rate_query
        )

        error_rate = await self.scalar(
            errors_query
        )

        request_count = await self.scalar(
            count_query
        )

        latency = await self.scalar(
            latency_query
        )

        error_fraction = None

        if request_rate is not None and request_rate > 0:

            error_fraction = (
                (error_rate or 0) / request_rate
            )

        return {
            "service": service,
            "window_minutes": window,
            "request_count": request_count,
            "requests_per_second": request_rate,
            "error_rate": error_fraction,
            "p95_latency_seconds": latency,
            "telemetry_available": (
                request_count is not None
                and error_fraction is not None
                and latency is not None
            ),
        }