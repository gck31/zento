#!/usr/bin/env bash
# Runs the Zento sync server natively (no Docker) on 0.0.0.0:8765.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/sync-server"
PORT="${BACKEND_PORT:-${PORT:-8765}}"

if [ ! -d .venv ]; then
  python3 -m venv .venv
fi
# shellcheck disable=SC1091
source .venv/bin/activate
pip install -q -r requirements.txt

echo "Zento sync server - use one of these URLs in the app's Sync tab:"
for iface in $(ifconfig -l 2>/dev/null); do
  ip=$(ipconfig getifaddr "$iface" 2>/dev/null || true)
  [ -n "$ip" ] && echo "  http://$ip:$PORT   ($iface)"
done
echo "  http://localhost:$PORT   (this Mac only)"
echo

exec uvicorn app.main:app --host 0.0.0.0 --port "$PORT"
