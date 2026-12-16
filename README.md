# Zento

Offline-first personal & work todo companion (React + Vite + Dexie + Capacitor Android) with optional LAN sync (`FastAPI` + SQLite WAL).

## Quick Start (Docker Compose)
1. Copy `.env.example` to `.env` and adjust `FRONTEND_PORT` (default `5173`), `BACKEND_PORT` (default `8765`), or `ZENTO_SYNC_TOKEN` if needed.
2. Start both services:
   ```bash
   docker compose up --build
   ```
3. Verify backend health: `http://localhost:8765/api/health` and frontend: `http://localhost:5173`.

## Native Execution (Without Docker)

### Backend (`sync-server/`, FastAPI + SQLite WAL)
- **Windows PowerShell:**
  ```powershell
  .\scripts\start-sync-server.ps1
  ```
- **macOS / Linux:**
  ```bash
  ./scripts/start-sync-server.sh
  ```
- **Manual `uvicorn`:**
  ```bash
  cd sync-server
  python -m venv .venv
  # Activate .venv, then:
  pip install -r requirements.txt
  uvicorn app.main:app --host 0.0.0.0 --port 8765
  ```
- Optional auth: set `ZENTO_SYNC_TOKEN` in `.env` or your shell; clients must send `X-Zento-Sync-Key`.

### Frontend (`apps/web/`)
```bash
cd apps/web
npm ci
npm run lint
npx tsc --noEmit
npm run build
npm run dev
```

## Android / Capacitor (`apps/web/android/`)
- Uses **Capacitor v8** (`8.7.1`), `compileSdkVersion = 36`, `targetSdkVersion = 36`.
- `CapacitorHttp` is enabled in `apps/web/capacitor.config.ts` so `http://<lan-ip>:8765` sync requests bypass WebView CORS/mixed-content traps.
- Note for **Android 17 (API 37)**: if bumping `targetSdkVersion` to `37`, add `android.permission.ACCESS_LOCAL_NETWORK` to `AndroidManifest.xml` and request it at runtime before LAN sync.
