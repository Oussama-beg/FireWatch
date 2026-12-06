# 🔥 FireWatch

FireWatch is a community fire-reporting web application built as a **microservices system**. Users report fires on a map, others can comment and vote, and people near a new report are notified automatically. Authorities get a dashboard to follow up on reports.



## Features

- Registration, login and profile management (token authentication)
- Four roles: **User**,  **Authority Officer**, **Administrator**
- Create, edit and delete fire reports with a location on an interactive map and media uploads
- Comments and votes on reports
- Asynchronous notifications to nearby users when a report is created (RabbitMQ)
- Authority dashboard and administrator account management (Django Admin + role editing)

## Architecture

```mermaid
flowchart LR
  UI[Frontend<br/>React + Vite] --> TR[Traefik]
  TR --> GW[API Gateway]
  GW --> AUTH[Auth Service]
  GW --> REP[Report Service]
  GW --> GEO[Geolocation Service]
  GW --> MED[Media Service]
  GW --> NOT[Notification Service]
  REP -- report.created --> MQ[(RabbitMQ)]
  MQ --> WRK[Notification Worker]
  WRK --> GEO
  WRK --> NOT
  CONSUL[(Consul)] -. discovery .- TR
```

| Component | Role |
|---|---|
| `frontend/` | React/Vite web UI |
| `api_gateway/` | Public API entry point; coordinates the services |
| `auth_service/` | Accounts, tokens, roles, permissions, Django Admin |
| `report_service/` | Reports, comments, votes; publishes `report.created` events |
| `geolocation_service/` | Saved locations, distance calculation, nearby-user matching |
| `media_service/` | Uploaded media storage |
| `notification_service/` | Notification API and RabbitMQ worker (`core/worker.py`) |
| PostgreSQL | One database per service (no cross-service database access) |
| RabbitMQ | Durable queue `notifications.report-created` |
| Consul | Service registration, health checks and discovery |
| Traefik | Reverse proxy / load balancer using the Consul Catalog |

**Notification flow:** Report Service → `report.created` event → RabbitMQ → Notification Worker → Geolocation Service (find nearby users) → Notification Service.

## Quick start (Docker)

Requirements: Docker Engine with the Compose plugin, and at least 4 GB of RAM.

```bash
git clone https://github.com/Oussama-beg/FireWatch.git
cd FireWatch
cp .env.example .env        # replace the secrets for anything beyond local development
docker compose up -d --build
docker compose ps
```

Create the first administrator:

```bash
docker compose exec auth-service python manage.py createsuperuser
```

Then open the app and register a normal user account from the UI.

| What | URL |
|---|---|
| Website (via Traefik) | http://localhost:18080/ |
| Vite dev server (direct) | http://localhost:15173/ |
| Django Admin | http://localhost:18111/admin/ |
| RabbitMQ management | http://localhost:15673/ |
| Consul UI | http://localhost:18500/ui/ |
| Traefik dashboard | http://localhost:18081/dashboard/ |

Service health checks (append `/health`): auth `:18111`, reports `:18112`, geolocation `:18113`, media `:18114`, notifications `:18115`.

> ⚠️ `docker compose down -v` deletes all database and broker volumes. Use plain `docker compose down` to stop without losing data.

### Environment variables

`.env.example` contains development defaults. Before any real deployment, replace `POSTGRES_PASSWORD`, `RABBITMQ_PASSWORD`, `DJANGO_SECRET_KEY`, `INTERNAL_SERVICE_TOKEN` and `NOTIFICATION_SERVICE_TOKEN` with long random values. The `EMAIL_*` variables are optional; leave them empty to use in-app notifications only.

## Tests

```bash
./scripts/test-all.sh                    # all services
./scripts/test-service.sh report-service # one service
```

Start or stop a single service with its dependencies:

```bash
./scripts/start-service.sh report-service
./scripts/stop-service.sh report-service
```

## Run without Docker (Linux)

Each Django service uses its own Python virtual environment.

Prerequisites: Python 3.11/3.12 with `python3-venv`, Node.js 20+, PostgreSQL, RabbitMQ. Consul and Traefik are optional (only needed to demonstrate discovery and proxying).

```bash
./scripts/setup-native.sh
cp .env.native.example .env.native   # the setup script creates this if missing
nano .env.native
./scripts/create-native-databases.sh
```

Start PostgreSQL and RabbitMQ with your service manager, then run each component in its own terminal:

```bash
./scripts/start-native-service.sh auth-service
./scripts/start-native-service.sh report-service
./scripts/start-native-service.sh geolocation-service
./scripts/start-native-service.sh media-service
./scripts/start-native-service.sh notification-service
./scripts/start-native-service.sh notification-worker
./scripts/start-native-service.sh api-gateway
./scripts/start-native-service.sh frontend
```

Frontend: http://127.0.0.1:15173/ · API Gateway: http://127.0.0.1:18000/ · Admin: http://127.0.0.1:18111/admin/

Run one service's tests natively with `./scripts/test-native-service.sh auth-service`. To use infrastructure on another host, set `DB_HOST`, `RABBITMQ_URL` and the service URL variables in `.env.native`.

## Multi-server deployment

Each microservice is designed to run on its own server. `docker-compose.local-servers.yml` only simulates this on a single machine; the real templates are in `deploy/multi-server/`.

1. **Control plane host** (PostgreSQL, RabbitMQ, Consul server, Traefik): in `deploy/multi-server/`, copy `.env.example` to `.env` and run `docker compose -f control-plane.compose.yml up -d --build`.
2. **Node hosts** (Auth, Report, Geolocation, Media, Notification, API Gateway): clone this repository on each host so the Docker build contexts resolve.
3. On each node, copy `deploy/multi-server/nodes/<service>/.env.example` to `.env` and set the node's real IP and the shared secrets. Start it from that folder with `docker compose up -d --build`.
4. Set each Consul agent's `retry_join` to the control-plane IP, and put the node's real IP in its service registration file.
5. Put all node IPs in the control-plane `.env`, expose only the required ports, and restrict them with firewall rules.
6. Start the control plane, then the backend nodes and the API Gateway node, then the frontend.
7. Check health and registration in the Consul UI.

See [`docs/DEPLOYMENT_EVIDENCE.md`](docs/DEPLOYMENT_EVIDENCE.md) for what to capture as proof of deployment.

## Notes and limitations

- Authentication uses DRF **token authentication** (not JWT).
- In a multi-server setup, `REPORT_SERVICE_URL` must be an address reachable from the API Gateway host; the Compose hostname `report-service` only resolves inside one Docker network.
- The multi-server files are starting templates. TLS, secret management, database replication and backups need environment-specific setup.
- Optional components from the assignment diagram (distributed cache, database replication, monitoring/logging stack) are not implemented.

## Security

- Never commit `.env`, `.env.native`, real tokens or passwords.
- Replace all development secrets before deploying.
- Restrict PostgreSQL, RabbitMQ, Consul and service ports to trusted hosts, and use HTTPS/TLS in production.
- Each service owns its database; services must not query another service's database directly.

## Documentation

- [`docs/WAMS_REQUIREMENTS_TRACEABILITY.md`](docs/WAMS_REQUIREMENTS_TRACEABILITY.md): mapping of the assignment requirements to the implementation
- [`docs/DEMO_CHECKLIST.md`](docs/DEMO_CHECKLIST.md): demo sequence
- [`docs/DEPLOYMENT_EVIDENCE.md`](docs/DEPLOYMENT_EVIDENCE.md): multi-server deployment evidence guide
- [`PATCH_NOTES.md`](PATCH_NOTES.md): changelog of recent fixes
