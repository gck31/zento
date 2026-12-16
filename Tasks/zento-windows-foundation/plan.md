# Implementation Plan: `zento-windows-foundation`

## Context & Existing Scaffolding Audit
The `zento` repository was initialized on macOS and already includes:
- **Frontend (`apps/web/`):** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 + Dexie 4 + Framer Motion 15 + Lucide React + Oxlint + Capacitor v8 (`8.7.1`).
- **Android (`apps/web/android/`):** Initialized Capacitor Android project (`com.zento.app`, `compileSdkVersion = 36`, `targetSdkVersion = 36`, Kotlin + Jetpack Glance widget, `network_security_config.xml` with `<base-config cleartextTrafficPermitted="true">`).
- **Backend (`sync-server/`):** FastAPI + SQLite (WAL) service with `GET /api/health` and `POST /api/sync` (last-write-wins merge by `updated_at`), currently missing `X-Zento-Sync-Key` token auth and Windows/Docker launch support.
- **Scripts & Rules:** `scripts/start-sync-server.sh`, `scripts/android-env.sh`, `.cursor/rules/zento-workspace.mdc`.

## Files to Create / Modify
1. **Workspace Rules & Memory:**
   - `.agents/rules/zento-workspace.md` — mirror `.cursor/rules/zento-workspace.mdc`.
   - `.agents/rules/learned-mistakes.md` — seed Android 17 LAN sync, CapacitorHttp, and Windows/Mac cross-OS guardrails.
2. **Git Hygiene:**
   - `.gitignore` — ignore `android/app/build/`, `android/app/release/`, `apps/web/android/app/build/`, `apps/web/android/app/release/`, `.env`, `data/*.db`, `*.db*`, `*.jks`, `*.keystore`, `.venv/`, `__pycache__/`.
   - `.gitattributes` — enforce LF line endings (`* text=auto eol=lf`) with binary entries for images/JARs/keystores.
3. **Android / Capacitor Config:**
   - `apps/web/capacitor.config.ts` — add `plugins: { CapacitorHttp: { enabled: true } }` and `server.allowNavigation` (`192.168.*`, `10.*`, `172.16.*`, `100.*`, `localhost`) while preserving existing `androidScheme: 'http'` and `cleartext: true`.
4. **Backend (`sync-server/`) & Cross-Platform Launch:**
   - `sync-server/app/main.py` — add optional `ZENTO_SYNC_TOKEN` (`X-Zento-Sync-Key` header via `hmac.compare_digest`) guard on `POST /api/sync` and explicit local-LAN + localhost CORS regex.
   - `sync-server/Dockerfile` — lightweight Python 3.13-slim container running `uvicorn`.
   - `apps/web/Dockerfile` — lightweight Node 24-alpine dev container running Vite on `5173`.
   - `docker-compose.yml` & `.env.example` — configurable `FRONTEND_PORT` (default `5173`), `BACKEND_PORT` (default `8765`), and optional `ZENTO_SYNC_TOKEN`.
   - `scripts/start-sync-server.ps1` & `scripts/start-sync-server.sh` — native `uvicorn` launch supporting `BACKEND_PORT` on Windows PowerShell and macOS.
   - `README.md` — concise setup guide for Windows, macOS, Docker, and Android 17.
5. **Frontend Optional Sync Key Support:**
   - `apps/web/src/sync/syncConfig.ts`, `apps/web/src/sync/syncService.ts`, `apps/web/src/components/SyncPanel.tsx` — store and forward optional `X-Zento-Sync-Key` header when configured.

## Storage, Offline-First & Edge Cases
- Dexie (`zento_offline_db`) remains the offline source of truth; no schema version bump required (`db.meta` already stores key/value pairs).
- SQLite WAL database (`sync-server/data/zento.db`) is preserved and mounted into Docker at `/app/data/zento.db`.
- If `ZENTO_SYNC_TOKEN` is unset/empty, sync works without auth for quick local testing; when set, mismatched/missing `X-Zento-Sync-Key` returns `401`.
- Android `targetSdkVersion` stays `36` (matching existing `variables.gradle`); Android 17 (`targetSdkVersion = 37`) `ACCESS_LOCAL_NETWORK` requirement is documented in `learned-mistakes.md` and `validation-packet.md`.

## Verification Plan
- Frontend: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` in `apps/web`.
- Backend (native): start `uvicorn app.main:app --host 0.0.0.0 --port 8765` and verify `GET /api/health` (`200 OK`), `POST /api/sync`, and `X-Zento-Sync-Key` auth enforcement.
- Docker: `docker compose build` and `docker compose up -d` smoke check against `http://127.0.0.1:8765/api/health` and `http://127.0.0.1:5173`, then `docker compose down`.
