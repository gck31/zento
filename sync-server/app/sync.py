"""Last-write-wins merge logic (by updated_at)."""
import sqlite3
from typing import List, Optional

from pydantic import BaseModel

from .db import COLUMNS


class TodoRow(BaseModel):
    id: str
    profile: str
    bucket: str
    title: str
    category: str = ""
    due_at: Optional[str] = None
    recurrence: str = "none"
    completed: int = 0
    snooze_count: int = 0
    created_at: str
    updated_at: str
    is_deleted: int = 0


class SyncRequest(BaseModel):
    items: List[TodoRow] = []
    since: Optional[str] = None


def merge(conn: sqlite3.Connection, items: List[TodoRow]) -> dict:
    stats = {"received": len(items), "applied": 0, "skipped": 0}
    placeholders = ",".join("?" for _ in COLUMNS)
    for it in items:
        row = conn.execute("SELECT updated_at FROM todos WHERE id = ?", (it.id,)).fetchone()
        if row is not None and row["updated_at"] >= it.updated_at:
            stats["skipped"] += 1
            continue
        values = [getattr(it, c) for c in COLUMNS]
        conn.execute(
            f"INSERT OR REPLACE INTO todos ({','.join(COLUMNS)}) VALUES ({placeholders})",
            values,
        )
        stats["applied"] += 1
    return stats


def fetch_since(conn: sqlite3.Connection, since: Optional[str]) -> List[dict]:
    if since:
        rows = conn.execute(
            "SELECT * FROM todos WHERE updated_at > ? ORDER BY updated_at", (since,)
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM todos ORDER BY updated_at").fetchall()
    return [dict(r) for r in rows]
