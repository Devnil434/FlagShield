# FlagShield

**Dependency-Aware Release Safety Intelligence for Flagsmith**

FlagShield is an open-source release safety platform built around self-hosted Flagsmith. It aims to help engineering teams understand the potential infrastructure impact of feature-flag changes and make safer release decisions.

## Problem

Feature flags allow developers to control feature releases without deploying new code. However, a flag can affect multiple interconnected services, making it difficult to understand its potential blast radius.

FlagShield aims to connect feature flags with infrastructure dependencies and runtime health signals.

## Current Features

- Self-hosted Flagsmith integration
- Management API connectivity
- Feature flag inventory foundation
- Infrastructure service registry
- Service dependency relationships
- Feature flag-to-service mappings
- FastAPI backend
- Initial Next.js dashboard
- SQLite persistence

## Planned Features

- Dependency-aware blast-radius analysis
- Pre-release risk scoring
- Prometheus metrics integration
- Runtime anomaly detection
- Incident timeline and correlation
- Human-approved remediation
- Flagsmith configuration rollback workflow

## Architecture

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: Python, FastAPI
- Feature flag platform: Self-hosted Flagsmith
- Database: SQLite
- ORM: SQLAlchemy
- HTTP client: HTTPX

## Development Setup

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd FlagShield
```

### 2. Start Flagsmith

```bash
docker compose -f infrastructure/flagsmith/docker-compose.yml up -d
```

### 3. Configure the backend

Create `backend/.env` using `backend/.env.example` and configure your Flagsmith Management API token.

### 4. Install backend dependencies

```bash
cd backend
python -m venv .venv
pip install -r requirements.txt
```

### 5. Run the backend

```bash
uvicorn app.main:app --reload --port 8001
```

### 6. Run the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

## API Documentation

FastAPI documentation: http://127.0.0.1:8001/docs

Flagsmith dashboard: http://localhost:8000

## Project Status

Phase 1 — Foundation.

This project is being developed for the Flagsmith Open Source Hackathon.

## License

MIT
