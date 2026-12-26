"""SQLite (WAL) storage for Zento sync."""
import os
import sqlite3
from pathlib import Path

DB_PATH = Path(os.environ.get("ZENTO_DB", Path(__file__).resolve().parent.parent / "data" / "zento.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS todos (
  id TEXT PRIMARY KEY,
  profile TEXT NOT NULL,
  bucket TEXT NOT NULL,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  progress INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT '',
  due_at TEXT,
  due_window TEXT,
  recurrence TEXT NOT NULL DEFAULT 'none',
  goal_id TEXT,
  plan_step_key TEXT,
  plan_order INTEGER,
  plan_content_hash TEXT,
  plan_updated INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  snooze_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  is_deleted INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_todos_updated ON todos(updated_at);
"""

COLUMNS = [
    "id", "profile", "bucket", "title", "notes", "progress", "category", "due_at", "due_window", "recurrence",
    "goal_id", "plan_step_key", "plan_order", "plan_content_hash", "plan_updated",
    "completed", "snooze_count", "created_at", "updated_at", "is_deleted",
]


def _ensure_columns(conn: sqlite3.Connection) -> None:
    existing = {row["name"] for row in conn.execute("PRAGMA table_info(todos)").fetchall()}
    if "notes" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN notes TEXT NOT NULL DEFAULT ''")
    if "progress" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN progress INTEGER NOT NULL DEFAULT 0")
    if "due_window" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN due_window TEXT")
    if "goal_id" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN goal_id TEXT")
    if "plan_step_key" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN plan_step_key TEXT")
    if "plan_order" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN plan_order INTEGER")
    if "plan_content_hash" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN plan_content_hash TEXT")
    if "plan_updated" not in existing:
        conn.execute("ALTER TABLE todos ADD COLUMN plan_updated INTEGER NOT NULL DEFAULT 0")


def connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    return conn


def init_db() -> None:
    with connect() as conn:
        conn.executescript(SCHEMA)
        _ensure_columns(conn)
