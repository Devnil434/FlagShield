import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings

from app.db.database import Base, engine

# Import models before create_all
from app.db import models
from app.workers.monitoring_worker import MonitoringWorker
from app.workers.reconciliation import reconcile_interrupted_operations

from app.api.routes import (
    health,
    flagsmith,
    services
)

from app.api.routes import (
    intelligence,
    monitoring,
)


Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    reconcile_interrupted_operations()
    task = None
    if settings.ENABLE_MONITORING_WORKER:
        worker = MonitoringWorker()
        task = asyncio.create_task(
            worker.run()
        )
    try:
        yield
    finally:
        if task is not None:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task


app = FastAPI(
    title="FlagShield API",
    description="Intelligent release safety platform for Flagsmith",
    version="0.3.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.CORS_ORIGINS.split(",")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(
    health.router,
    prefix="/api",
    tags=["Health"]
)


app.include_router(
    flagsmith.router,
    prefix="/api/flagsmith",
    tags=["Flagsmith"]
)


app.include_router(
    services.router,
    prefix="/api/services",
    tags=["Services"]
)


@app.get("/")
def root():

    return {
        "name": "FlagShield",
        "description": "Feature Flag Release Safety Platform",
        "version": "0.1.0",
        "status": "running"
    }

from app.api.routes import (
    health,
    flagsmith,
    services,
    dependencies,
    mappings
)

app.include_router(
    dependencies.router,
    prefix="/api/dependencies",
    tags=["Dependencies"]
)

app.include_router(
    mappings.router,
    prefix="/api/mappings",
    tags=["Flag Mappings"]
)

app.include_router(
    intelligence.router,
    prefix="/api/intelligence",
    tags=["Intelligence"],
)

app.include_router(
    monitoring.router,
    prefix="/api/monitoring",
    tags=["Monitoring"],
)

from app.api.routes import (
    incidents,
    remediation,
    overview,
)

app.include_router(
    incidents.router,
    prefix="/api/incidents",
    tags=["Incidents"],
)

app.include_router(
    remediation.router,
    prefix="/api/remediation",
    tags=["Remediation"],
)

app.include_router(
    overview.router,
    prefix="/api/overview",
    tags=["Overview"],
)
