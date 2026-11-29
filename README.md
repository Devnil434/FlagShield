# 🛡️ FlagShield

### Ship fearlessly. Detect intelligently. Roll back safely.

**Dependency-aware release intelligence and incident remediation powered by Flagsmith.**

FlagShield extends feature flag management with infrastructure-aware risk analysis, runtime monitoring, incident correlation and human-approved remediation.

## The Problem

Feature flags make software releases faster and more flexible. However, enabling a feature can introduce unexpected regressions across interconnected services.

Developers often need to manually investigate monitoring dashboards, identify recent configuration changes, understand affected dependencies and decide whether a rollback is necessary.

FlagShield brings these activities together into one release safety workflow.

## The Solution

FlagShield combines feature flag configuration, service dependency graphs and real runtime telemetry to help developers understand release risks and respond to incidents.


## Screenshots

### Release Command Center

![Overview](docs/screenshots/01-overview.png)

### Release Intelligence

![Intelligence](docs/screenshots/02-intelligence.png)

### Incident Remediation

![Incident](docs/screenshots/03-incident.png)

### Verified Recovery

![Recovery](docs/screenshots/05-recovery.png)


## Key Features

- **Dependency-aware blast radius:** Identify directly and indirectly affected services.
- **Release risk simulation:** Evaluate hypothetical rollout scenarios using explainable risk factors.
- **Real-time observability:** Monitor application errors and latency using Prometheus.
- **Incident correlation:** Associate runtime anomalies with recent Flagsmith configuration changes.
- **Human-approved remediation:** Restore previous feature flag states through the Flagsmith Management API.
- **Recovery verification:** Observe application health after remediation.
- **Persistent audit timeline:** Maintain a chronological record of release incidents and remediation actions.

## How It Works

1. A developer changes a feature flag in Flagsmith.
2. FlagShield records the observed configuration change.
3. Prometheus collects application performance metrics.
4. The monitoring worker detects repeated anomalies.
5. The correlation engine evaluates recent flag changes and service dependencies.
6. FlagShield creates an incident and proposes remediation when sufficient evidence exists.
7. A developer reviews and approves the proposed rollback.
8. FlagShield restores the previous environment-level flag state.
9. Runtime monitoring verifies application recovery.

## Architecture

```mermaid
flowchart TD
    UI[Next.js Dashboard] --> API[FastAPI Backend]
    FS[Flagsmith] --> FW[Flag Watcher]
    APP[Demo Payment Service] --> PROM[Prometheus]
    FS --> APP
    PROM --> HW[Health Watcher]
    FW --> CE[Correlation Engine]
    HW --> CE
    GRAPH[NetworkX Dependency Graph] --> CE
    CE --> DB[(SQLite)]
    API --> DB
    UI --> APPROVAL[Human Approval]
    APPROVAL --> RE[Remediation Engine]
    RE --> FS
    HW --> REC[Recovery Verification]
    REC --> DB
```

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Visualization | React Flow, Recharts |
| Backend | FastAPI, Python |
| Feature management | Flagsmith |
| Observability | Prometheus |
| Graph analysis | NetworkX |
| Persistence | SQLAlchemy, SQLite |
| Infrastructure | Docker Compose |
| Testing | Pytest |

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Python
- Node.js and npm
- A configured Flagsmith project and Development environment

### Configuration

Copy the provided environment templates and configure the Flagsmith Management API credentials, environment identifier, feature-state identifier and Prometheus connection.

Keep all credentials private.

Configure the `new_payment_engine` feature flag in Flagsmith and initialize the service dependency mappings.

### Start the Application

Follow the instructions in `docs/setup.md` for the verified local setup.

### Application URLs

| Application | URL |
|---|---|
| FlagShield | http://localhost:3000 |
| Release Intelligence | http://localhost:3000/intelligence |
| Incident Command Center | http://localhost:3000/incidents |
| API Documentation | http://localhost:8001/docs |
| Flagsmith | http://localhost:8010 |
| Prometheus | http://localhost:9090 |

## Demonstration Scenario

FlagShield includes a demo Payment Service controlled by the `new_payment_engine` feature flag.

Enabling the experimental implementation introduces controlled performance regressions in the demonstration environment.

FlagShield observes the resulting runtime anomalies, evaluates the associated release and proposes a rollback.

After human approval, the previous flag state is restored and the application is monitored for recovery.

## Why Flagsmith?

Flagsmith is central to the FlagShield workflow.

It provides the feature configuration that controls application behavior, the observed release changes used for incident correlation and the Management API used to execute approved remediation.

FlagShield builds on Flagsmith rather than replacing it.

## Safety and Limitations

FlagShield is a hackathon MVP intended for trusted development environments.

Risk and correlation scores are explainable heuristics, not statistical probabilities of failure or proof of causation.

The current demonstration focuses on one monitored feature flag and one instrumented service. Other mapped services represent potential dependency impact.

Remediation requires human approval and restores only the supported environment-level boolean flag state.

Production deployment would require stronger authentication, authorization, concurrency controls, telemetry validation and operational safeguards.

## Roadmap

- Multi-environment monitoring
- Multi-flag incident correlation
- Webhook-based change detection
- OpenTelemetry integration
- GitOps integration
- Version-aware rollback
- Role-based approval workflows
- Historical release analytics

## Contributing

Issues, feedback and pull requests are welcome.

## Hackathon

Built for the WeMakeDevs × Flagsmith Hackathon.

## License

See the LICENSE file for licensing information.