#!/usr/bin/env bash
# Fill FireWatch with demo accounts, reports, comments and votes. Stack must be running.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/seed_demo.py
