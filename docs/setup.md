# 🛠️ FlagShield Local Setup & Troubleshooting Guide

This guide provides detailed instructions for setting up FlagShield, configuring Flagsmith credentials, and verifying local container infrastructure.

---

## 1. Architecture & Port Map

Before starting, ensure the following local ports are available:

| Port | Service | Notes |
|---|---|---|
| `3000` | FlagShield Frontend (Next.js) | Operator Console |
| `8001` | FlagShield Backend (FastAPI) | Core API & Monitoring Worker |
| `8002` | Demo Payment Service | Mock instrumented microservice |
| `8010` | Flagsmith Engine & Web UI | Self-hosted Flagsmith instance |
| `9090` | Prometheus Server | Telemetry scraper & time-series database |
| `5432` | PostgreSQL (Flagsmith DB) | Internal database for Flagsmith |

---

## 2. Infrastructure Initialization

### Start Flagsmith
```powershell
docker compose -f infrastructure/flagsmith/docker-compose.yml up -d
```

Flagsmith will run initial database migrations. Check readiness:
```powershell
docker logs -f flagsmith-flagsmith-1
```
Once you see `Flagsmith started` or HTTP 200 responses on `http://localhost:8010`, continue to the next step.

### Start Prometheus
```powershell
docker compose -f infrastructure/prometheus/docker-compose.yml up -d
```
Verify Prometheus at `http://localhost:9090`. Under **Status -> Targets**, you should see the Prometheus self-scrape target active.

---

## 3. Flagsmith Project Configuration

1. Open `http://localhost:8010` in your browser.
2. Register an initial administrative user (e.g., `admin@flagshield.local`).
3. Click **Create Project** and name it `FlagShield Demo`.
4. Inside the **Development** environment:
   - Click **Create Feature**.
   - Set the Flag Name to `new_payment_engine`.
   - Set Value type to **Boolean** and leave Enabled **OFF**.
5. Retrieve your API tokens:
   - **Environment Key**: Go to *Project Settings -> Development Environment -> Keys* and copy the client-side Environment Key.
   - **Master API Key**: Go to *Settings -> Master API Keys -> Create Key*. Name it `FlagShield Remediation` and copy the key.

---

## 4. FlagShield Environment Setup

Copy template files into active configurations:
```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item demo-app/.env.example demo-app/.env
```

### Configure `backend/.env`
Update the following keys in `backend/.env`:
- `FLAGSMITH_MANAGEMENT_TOKEN`: Your Master API Key from Flagsmith.
- `FLAGSMITH_ENVIRONMENT_ID`: Your Development Environment Key from Flagsmith.
- `FLAGSMITH_FEATURESTATE_ID`: Featurestate ID (typically `1`).
- `ENABLE_MONITORING_WORKER`: Set to `true`.
- `ENABLE_ROLLBACK`: Set to `true`.
- `REMEDIATION_APPROVAL_KEY`: Set to `oZk57Pa1v9jSYkR0c8Tm3Z541jVHbY_x52Z4EwRUUVw`.

### Configure `demo-app/.env`
Update `demo-app/.env`:
- `FLAGSMITH_ENVIRONMENT_KEY`: Your Development Environment Key from Flagsmith.

---

## 5. Build and Launch FlagShield Services

```powershell
docker compose up -d --build
```

Verify that all three containers are healthy:
```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

---

## 6. Seed Dependency Topology

Run the database seed script inside the backend container to populate the microservice topology and flag mappings:

```powershell
docker exec -i flagshield-backend python -m app.scripts.seed_data
```

Expected output:
```
INFO:flagshield.seed:Seeding completed successfully: 5 services, 5 dependencies, 6 flag mappings.
```

---

## 7. Troubleshooting & Verification

### Checking Telemetry Scrapes
Open Prometheus (`http://localhost:9090`) and run the query:
```promql
sum(rate(flagshield_http_requests_total[1m]))
```
If this query returns results while `python demo-app/load_generator.py` is running, telemetry collection is operating correctly.

### Checking Incident Status
Query the backend directly:
```powershell
Invoke-RestMethod -Uri "http://localhost:8001/api/incidents/" | ConvertTo-Json -Depth 3
```
