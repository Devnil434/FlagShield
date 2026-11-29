# 🛡️ FlagShield

<div align="center">

### Ship Fearlessly. Detect Intelligently. Roll Back Safely.

**Closed-loop release intelligence and automated incident remediation powered by Flagsmith.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python: 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![Flagsmith](https://img.shields.io/badge/Flagsmith-Integrated-ED5C37?logo=flagsmith&logoColor=white)](https://flagsmith.com)
[![Prometheus](https://img.shields.io/badge/Prometheus-Telemetry-E6522C?logo=prometheus&logoColor=white)](https://prometheus.io)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docker.com)

[Overview](#-overview) •
[Key Features](#-key-features) •
[Architecture](#-architecture) •
[Quick Start](#-quick-start) •
[Demo Scenario](#-demo-walkthrough) •
[Configuration](#-configuration-reference) •
[Tech Stack](#-technology-stack)

</div>

---

## 📖 Overview

Feature flags allow modern engineering teams to ship continuously and decouple deployment from release. However, progressive rollouts across distributed microservices can introduce **cascading failures, unexpected latency regressions, and cross-service anomalies** that are difficult to diagnose in real time.

When an outage strikes, operators are left cross-referencing monitoring graphs, tracking down who toggled what flag, and debating whether a rollback will cause more harm than good.

**FlagShield brings closed-loop safety to feature flag operations:**
1. **Maps dependencies**: Understands which microservices directly or indirectly depend on each feature flag.
2. **Simulates risk**: Calculates blast radius and risk exposure before rolling out flag changes.
3. **Correlates runtime anomalies**: Ingests real-time Prometheus telemetry (error rate, P95 latency) and automatically associates service degradation with recent Flagsmith release events.
4. **Enables one-click remediation**: Generates an exact, human-approved rollback proposal and restores the healthy environment state through the Flagsmith Management API.
5. **Verifies recovery**: Continues monitoring live telemetry post-remediation until services restabilize.

---

## 📸 Screenshots

| Release Intelligence & Blast Radius | Incident Command & Evidence Correlation |
| :---: | :---: |
| ![Release Intelligence](docs/screenshots/01-intelligence.png) | ![Incident Command](docs/screenshots/02-incident.png) |
| *Dependency topology mapping & blast radius simulation* | *Live anomaly correlation, blast radius, and candidate ranking* |

| Remediation Execution & Operator Approval | Telemetry Recovery & Audit Timeline |
| :---: | :---: |
| ![Remediation Execution](docs/screenshots/03-remediation.png) | ![Verified Recovery](docs/screenshots/04-recovery.png) |
| *Human-in-the-loop rollback proposal with secret key verification* | *Continuous post-rollback recovery monitoring & audit log* |

---

## ✨ Key Features

- **🌐 Dependency-Aware Blast Radius Analysis**: Uses a directed graph model (NetworkX) to analyze upstream callers, direct service owners, and downstream indirect dependencies.
- **🎯 Rollout Risk Simulator**: Evaluates proposed rollout percentages against service criticality, dependency depth, and monitoring coverage before changing flags in production.
- **🔍 Automated Anomaly & Change Correlation**: Correlates runtime telemetry anomalies (spiking error rates, P95 latency degradation) against a chronological window of Flagsmith flag changes.
- **🛡️ Operator-in-the-Loop Safe Remediation**: Proposes actionable rollback payloads with cryptographic key authorization. Protects against stale execution if flags were modified out-of-band.
- **📊 Closed-Loop Recovery Verification**: Enforces multi-sample health confirmations (healthy error rate + normalized latency) before marking an incident resolved.
- **📜 Immutable Audit Timeline**: Tracks every stage of an incident lifecycle: creation, flag association, rollback proposal, execution, and final recovery.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Client Layer
        UI["🖥️ Next.js Console<br/>(Tailwind CSS + React Flow)"]
    end

    subgraph FlagShield Platform
        API["⚡ FastAPI Backend"]
        DB[("💾 SQLite<br/>(Incidents & Graphs)")]
        CE["🧠 Correlation Engine<br/>(Time-decay + Dependency)"]
        GE["🕸️ Graph Engine<br/>(NetworkX)"]
        RE["🛡️ Remediation Engine<br/>(Flagsmith API)"]
        MW["⏱️ Monitoring Worker<br/>(Background Daemon)"]
    end

    subgraph Telemetry & Control Plane
        FS["🚩 Flagsmith<br/>(Feature Flags Control Plane)"]
        PROM["📈 Prometheus<br/>(Time-Series Metrics)"]
    end

    subgraph Monitored Infrastructure
        SVC["💳 Payment Service<br/>(Demo FastAPI Service)"]
        LG["🤖 Load Generator<br/>(Synthetic Traffic)"]
    end

    LG -->|HTTP Traffic| SVC
    FS -->|Flag State Polling| SVC
    SVC -->|Metrics Exporter| PROM
    
    MW -->|Polls Telemetry| PROM
    MW -->|Watches Changes| FS
    MW -->|Triggers Correlation| CE
    
    CE -->|Queries Topology| GE
    CE -->|Persists Incidents| DB
    API -->|Reads / Writes| DB
    UI -->|REST API| API
    
    UI -->|Operator Approval| RE
    RE -->|PATCH Feature State| FS
    MW -->|Verifies Restabilization| PROM
```

---

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/)
- [Python 3.11+](https://www.python.org/) (for local load generation or scripts)
- [Node.js 20+](https://nodejs.org/) (optional, if running frontend outside Docker)
- PowerShell (Windows) or Bash (macOS/Linux)

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/Devnil434/FlagShield.git
cd FlagShield
```

---

### Step 2: Start Infrastructure (Flagsmith & Prometheus)

FlagShield provides self-contained Docker Compose configurations for its dependencies:

```powershell
# 1. Start Flagsmith (Postgres + Flagsmith Engine)
docker compose -f infrastructure/flagsmith/docker-compose.yml up -d

# 2. Start Prometheus Telemetry
docker compose -f infrastructure/prometheus/docker-compose.yml up -d
```

> **Wait 30–45 seconds** for Flagsmith database migrations and health checks to complete. Verify at `http://localhost:8010`.

---

### Step 3: Configure Flagsmith

1. Open **`http://localhost:8010`** in your browser.
2. Create an admin account and sign in.
3. Create a project named **`FlagShield Demo`** (Project ID defaults to `1`).
4. In the **Development** environment:
   - Create a feature flag named **`new_payment_engine`**.
   - Leave it **Disabled (OFF)** by default.
5. Obtain the credentials from the Flagsmith dashboard:
   - **Server-Side Environment Key**: Found under *Project Settings -> Development Environment Keys*.
   - **Master API Token (Management Token)**: Found under *Settings -> Master API Keys*.
   - **Feature State ID**: Inspect the feature flag via API or the Flagsmith UI (defaults to `1` in fresh setups).

---

### Step 4: Configure Environment Files

Copy the provided environment templates:

```powershell
# Backend configuration
Copy-Item backend/.env.example backend/.env

# Frontend configuration
Copy-Item frontend/.env.example frontend/.env.local

# Demo payment service configuration
Copy-Item demo-app/.env.example demo-app/.env
```

Open `backend/.env` and update the Flagsmith variables:

```ini
# Flagsmith Configuration
FLAGSMITH_BASE_URL=http://localhost:8010/api/v1
FLAGSMITH_API_TOKEN=your_master_api_key_here
FLAGSMITH_PROJECT_ID=1
FLAGSMITH_ENVIRONMENT_ID=your_development_environment_key_here
FLAGSMITH_MANAGEMENT_BASE_URL=http://localhost:8010/api/v1
FLAGSMITH_MANAGEMENT_TOKEN=your_master_api_key_here
FLAGSMITH_FEATURESTATE_ID=1

# Worker & Remediation Safeguards
ENABLE_MONITORING_WORKER=true
ENABLE_ROLLBACK=true
REMEDIATION_APPROVAL_KEY=oZk57Pa1v9jSYkR0c8Tm3Z541jVHbY_x52Z4EwRUUVw
```

Open `demo-app/.env` and supply the client-side environment key:

```ini
FLAGSMITH_FLAGS_URL=http://localhost:8010/api/v1/flags/
FLAGSMITH_ENVIRONMENT_KEY=your_development_environment_key_here
```

---

### Step 5: Launch FlagShield Platform

Start the core platform (Backend, Frontend, and Demo Payment Service):

```powershell
# Using the automated startup script (Windows)
.\scripts\start.ps1

# OR manually via Docker Compose
docker compose up -d --build
```

---

### Step 6: Seed Dependency Graph & Flag Mappings

Seed the microservice dependency topology into FlagShield's SQLite database:

```powershell
docker exec -i flagshield-backend python -m app.scripts.seed_data
```

This populates 5 interconnected microservices (`API Gateway`, `Payment Service`, `User Service`, `PostgreSQL`, `Redis`) and associates `new_payment_engine` with its blast radius.

---

## 🎯 Demo Walkthrough

Experience closed-loop automated incident remediation end-to-end:

### 1. Start Background Traffic Generator
Open a separate terminal and start continuous synthetic payments traffic:

```powershell
python demo-app/load_generator.py
```
*You will see continuous `HTTP 200` responses in the console.*

---

### 2. Trigger the Production Anomaly
1. Go to the Flagsmith dashboard at `http://localhost:8010`.
2. Toggle the flag **`new_payment_engine`** to **ON (Enabled)**.
3. The Payment Service switches to the experimental engine, which introduces simulated latency (600–1200ms) and random 500 errors (~35% failure rate).

---

### 3. Observe Automated Incident Detection & Correlation
1. Open the FlagShield Dashboard at **`http://localhost:3000/incidents`**.
2. Within **20–30 seconds** (after 2 consecutive degraded Prometheus samples):
   - A new incident (`Payment Service performance anomaly`) is generated automatically.
   - FlagShield highlights the suspected flag: `new_payment_engine` with high correlation confidence (>85%).
   - The blast radius panel identifies direct impact on `Payment Service` and indirect impact on `API Gateway`.
   - A rollback proposal is generated: `new_payment_engine (ON → OFF)`.

---

### 4. Authorize Human-Approved Rollback
1. Under the **Recommended remediation** card, verify the operator approval key (prefilled with demo key).
2. Click **Approve rollback**.
3. FlagShield instantly calls the Flagsmith Management API to restore the flag to `False`.
4. Status transitions to **`verifying_recovery`** with live progress indication.

---

### 5. Automated Recovery Verification
1. The Payment Service detects the flag restoration within 2 seconds and reverts to the stable code path.
2. Telemetry restabilizes: error rate drops to `0.0%` and P95 latency drops to `<200ms`.
3. After 3 consecutive healthy Prometheus evaluations (~30s), FlagShield automatically marks the incident as **`resolved`** (green chip).

---

## 🌐 Application URL Reference

| Service | Port | URL | Description |
|---|---|---|---|
| **FlagShield Dashboard** | `3000` | [http://localhost:3000](http://localhost:3000) | Next.js console & overview |
| **Release Intelligence** | `3000` | [http://localhost:3000/intelligence](http://localhost:3000/intelligence) | Dependency graph & blast radius simulator |
| **Incident Command Center** | `3000` | [http://localhost:3000/incidents](http://localhost:3000/incidents) | Live incident correlation & remediation |
| **Backend API (Swagger Docs)** | `8001` | [http://localhost:8001/docs](http://localhost:8001/docs) | Interactive FastAPI documentation |
| **Flagsmith Admin UI** | `8010` | [http://localhost:8010](http://localhost:8010) | Flagsmith feature flag management |
| **Prometheus Dashboard** | `9090` | [http://localhost:9090](http://localhost:9090) | Telemetry graphs & metrics browser |
| **Demo Payment Service** | `8002` | [http://localhost:8002/health](http://localhost:8002/health) | Instrumented mock payment microservice |

---

## ⚙️ Configuration Reference

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:////data/flagshield.db` | SQLAlchemy connection string |
| `FLAGSMITH_MANAGEMENT_BASE_URL` | `http://host.docker.internal:8010/api/v1` | Flagsmith Management API endpoint |
| `FLAGSMITH_MANAGEMENT_TOKEN` | *Required* | Flagsmith Master API key for rollback PATCH |
| `FLAGSMITH_ENVIRONMENT_ID` | *Required* | Flagsmith environment key or ID |
| `FLAGSMITH_FEATURESTATE_ID` | `1` | ID of the featurestate resource in Flagsmith |
| `PROMETHEUS_BASE_URL` | `http://host.docker.internal:9090` | Prometheus server endpoint |
| `MONITOR_INTERVAL_SECONDS` | `10` | Frequency of telemetry evaluation loop |
| `CORRELATION_WINDOW_SECONDS` | `300` | Time horizon to search for flag changes |
| `ANOMALY_CONFIRMATIONS` | `2` | Consecutive bad samples before declaring incident |
| `RECOVERY_CONFIRMATIONS` | `3` | Consecutive healthy samples before resolving incident |
| `ERROR_RATE_THRESHOLD` | `0.05` | Error rate ratio threshold (5%) |
| `LATENCY_P95_THRESHOLD_SECONDS` | `0.5` | P95 latency threshold (500ms) |
| `REMEDIATION_APPROVAL_KEY` | *Secret* | Secret key required to approve rollbacks |

---

## 💻 Technology Stack

- **Frontend**: Next.js 16 (Turbopack, App Router), TypeScript, Tailwind CSS, React Flow, Lucide Icons.
- **Backend API**: FastAPI, Python 3.12, Pydantic v2, SQLAlchemy, Uvicorn.
- **Feature Management**: Flagsmith (Self-hosted & Cloud-compatible).
- **Observability**: Prometheus (Client library & Scraper engine).
- **Topology & Graph Analysis**: NetworkX (Directed graph traversal & centrality algorithms).
- **Database**: SQLite (Zero-configuration file-backed relational store).
- **Containerization**: Docker Compose with multi-stage production builds.

---

## 🔒 Security & Safeguards

- **Human-in-the-Loop Approval**: Automated rollback proposals require explicit operator confirmation with an authorized secret key.
- **Stale Change Protection**: Before restoring flags, FlagShield verifies that no conflicting out-of-band changes occurred in Flagsmith.
- **Deduplication Locks**: The monitoring daemon prevents alert storms by locking incident generation while a prior incident is under verification.
- **Zero Mocking**: All demonstration metrics, telemetry anomalies, and flag operations reflect real HTTP traffic and live Flagsmith state.

---

## 🗺️ Roadmap

- [ ] **Multi-Environment Support**: Simultaneous monitoring across Staging, Canary, and Production.
- [ ] **Multi-Flag Composite Correlation**: Correlating complex releases involving multiple flag updates.
- [ ] **Webhook Ingestion**: Real-time push notifications from Flagsmith audit logs to reduce polling latency.
- [ ] **OpenTelemetry Support**: Native distributed tracing integration for span-level fault localization.
- [ ] **Role-Based Access Control (RBAC)**: Fine-grained remediation privileges linked to SSO/OIDC.

---

## 🏆 Hackathon Context

FlagShield was conceived and engineered for the **WeMakeDevs × Flagsmith   Toggle War Hackathon**. It demonstrates how feature flag systems can evolve from passive configuration switches into proactive, self-healing release safety platforms.

---

**AI Assistance & Acknowledgments**

- ChatGPT — Architecture, implementation guidance, debugging and documentation.
- Google Antigravity — AI-assisted coding and UI development.
- Hallmark — Design guidance and interface refinement.

Built with human creativity, engineering decisions and AI-assisted development.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
