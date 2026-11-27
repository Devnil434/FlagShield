import asyncio
import os
import random
import time

from contextlib import asynccontextmanager

import httpx

from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException, Response

from prometheus_client import (
    Counter,
    Histogram,
    Gauge,
    generate_latest,
    CONTENT_TYPE_LATEST,
)


load_dotenv()

FLAGS_URL = os.getenv(
    "FLAGSMITH_FLAGS_URL",
    "http://localhost:8010/api/v1/flags/",
)

ENVIRONMENT_KEY = os.getenv(
    "FLAGSMITH_ENVIRONMENT_KEY", ""
)

SERVICE_NAME = "Payment Service"

REQUESTS = Counter(
    "flagshield_http_requests_total",
    "Total demo payment requests",
    ["service", "status"],
)

LATENCY = Histogram(
    "flagshield_http_request_duration_seconds",
    "Payment request duration",
    ["service"],
    buckets=(
        0.05, 0.1, 0.2, 0.3, 0.5,
        0.75, 1.0, 1.5, 2.0, 5.0,
    ),
)

FLAG_STATE = Gauge(
    "flagshield_feature_enabled",
    "Last successfully evaluated flag state",
    ["flag"],
)

FLAGS_AVAILABLE = Gauge(
    "flagshield_flagsmith_available",
    "Whether flag evaluation succeeded",
)

flag_enabled = False
flag_available = False


async def refresh_flags():

    global flag_enabled, flag_available

    async with httpx.AsyncClient(timeout=5.0) as client:

        while True:

            try:
                response = await client.get(
                    FLAGS_URL,
                    headers={
                        "X-Environment-Key": ENVIRONMENT_KEY
                    },
                )

                response.raise_for_status()

                flags = response.json()

                target = next(
                    (
                        item for item in flags
                        if item.get("feature", {}).get("name")
                        == "new_payment_engine"
                    ),
                    None,
                )

                if target is None:
                    raise ValueError("Required flag not found")

                flag_enabled = bool(target["enabled"])
                flag_available = True

                FLAG_STATE.labels(
                    flag="new_payment_engine"
                ).set(int(flag_enabled))

                FLAGS_AVAILABLE.set(1)

            except (
                httpx.HTTPError,
                ValueError,
                KeyError,
                TypeError,
            ):
                flag_available = False
                FLAGS_AVAILABLE.set(0)

            await asyncio.sleep(2)


@asynccontextmanager
async def lifespan(app: FastAPI):

    task = asyncio.create_task(refresh_flags())

    yield

    task.cancel()

    try:
        await task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="FlagShield Demo Payment API",
    lifespan=lifespan,
)


@app.get("/health")
async def health():

    return {
        "service": SERVICE_NAME,
        "flagsmith_available": flag_available,
        "last_known_flag_enabled": flag_enabled,
    }


@app.post("/payment")
async def process_payment():

    start = time.perf_counter()

    status = "200"

    try:

        if not flag_available:
            status = "503"

            raise HTTPException(
                status_code=503,
                detail="Flag configuration unavailable",
            )

        if flag_enabled:

            # Deliberately faulty experimental implementation.
            await asyncio.sleep(
                random.uniform(0.6, 1.2)
            )

            if random.random() < 0.35:

                status = "500"

                raise HTTPException(
                    status_code=500,
                    detail="Simulated payment engine failure",
                )

        else:

            # Stable implementation.
            await asyncio.sleep(
                random.uniform(0.05, 0.15)
            )

        return {
            "status": "success",
            "engine": (
                "experimental"
                if flag_enabled
                else "stable"
            ),
        }

    finally:

        REQUESTS.labels(
            service=SERVICE_NAME,
            status=status,
        ).inc()

        LATENCY.labels(
            service=SERVICE_NAME
        ).observe(time.perf_counter() - start)


@app.get("/metrics")
def metrics():

    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST,
    )