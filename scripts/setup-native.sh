#!/usr/bin/env bash
# Prepare independent Python environments and frontend dependencies for host-native WAMS runs.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PYTHON="${PYTHON:-python3}"
for service in auth_service report_service geolocation_service media_service notification_service api_gateway; do
  echo "[setup] $service"
  "$PYTHON" -m venv "$service/.venv"
  "$service/.venv/bin/python" -m pip install --upgrade pip
  "$service/.venv/bin/pip" install -r "$service/requirements.txt"
done
if command -v npm >/dev/null 2>&1; then
  (cd frontend && npm install)
else
  echo "npm is not installed. Install Node.js 20+ to run the frontend natively." >&2
fi
if [[ ! -f .env.native ]]; then cp .env.native.example .env.native; fi
cat <<'MSG'

Native dependencies still required (outside Docker):
  - PostgreSQL running locally, with role/database setup from docker/init-databases.sql
  - RabbitMQ running locally for report-created notifications
  - Consul and Traefik only if you want to demonstrate registry/proxy on the host
See README.md -> Run without Docker.
MSG
