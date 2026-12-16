"""Zento LAN sync server: FastAPI + SQLite (WAL), run natively on the host."""
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .db import connect, init_db
from .sync import SyncRequest, fetch_since, merge

app = FastAPI(title="Zento Sync", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict:
    with connect() as conn:
        mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        total = conn.execute("SELECT COUNT(*) FROM todos").fetchone()[0]
    return {
        "status": "ok",
        "journal_mode": mode,
        "todos": total,
        "server_time": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/sync")
def sync(req: SyncRequest) -> dict:
    with connect() as conn:
        stats = merge(conn, req.items)
        conn.commit()
        items = fetch_since(conn, req.since)
        stats["returned"] = len(items)
        stats["total"] = conn.execute("SELECT COUNT(*) FROM todos").fetchone()[0]
    return {"items": items, "stats": stats}
