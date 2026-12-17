"""Zento LAN sync server: FastAPI + SQLite (WAL), run natively on host or in Docker."""
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import hmac
import os
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .db import connect, init_db
from .sync import SyncRequest, fetch_since, merge

LAN_ORIGIN_REGEX = (
    r"^https?://("
    r"localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|"
    r"192\.168\.\d{1,3}\.\d{1,3}|"
    r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
    r"172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|"
    r"100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}|"
    r"[a-zA-Z0-9-]+\.local"
    r")(:\d+)?$|^capacitor://localhost$"
)


def _sync_token() -> str:
    return os.environ.get("ZENTO_SYNC_TOKEN", "").strip()


def _extra_cors_origins() -> list[str]:
    raw = os.environ.get("ZENTO_CORS_ORIGINS", "")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def require_sync_token(
    x_zento_sync_key: Optional[str] = Header(default=None, alias="X-Zento-Sync-Key"),
) -> None:
    expected = _sync_token()
    if not expected:
        return
    if not x_zento_sync_key or not hmac.compare_digest(x_zento_sync_key, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing X-Zento-Sync-Key")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Zento Sync", version="0.3.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_extra_cors_origins(),
    allow_origin_regex=LAN_ORIGIN_REGEX,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Zento-Sync-Key"],
)


@app.get("/api/health")
def health() -> dict:
    with connect() as conn:
        mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        total = conn.execute("SELECT COUNT(*) FROM todos").fetchone()[0]
    return {
        "status": "ok",
        "journal_mode": mode,
        "todos": total,
        "auth_required": bool(_sync_token()),
        "server_time": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/sync", dependencies=[Depends(require_sync_token)])
def sync(req: SyncRequest) -> dict:
    with connect() as conn:
        stats = merge(conn, req.items)
        conn.commit()
        items = fetch_since(conn, req.since)
        stats["returned"] = len(items)
        stats["total"] = conn.execute("SELECT COUNT(*) FROM todos").fetchone()[0]
    return {"items": items, "stats": stats}
