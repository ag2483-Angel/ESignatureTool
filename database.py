import sqlite3
import os

DATABASE_PATH = os.environ.get("DATABASE_PATH", "inventory.db")


def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS inventory_items (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            name            TEXT NOT NULL,
            quantity        REAL NOT NULL DEFAULT 1,
            unit            TEXT NOT NULL DEFAULT 'count',
            image_data      TEXT,
            location        TEXT,
            calories        REAL,
            serving_size    TEXT,
            protein_g       REAL,
            carbs_g         REAL,
            fat_g           REAL,
            sodium_mg       REAL,
            fiber_g         REAL,
            sugar_g         REAL,
            notes           TEXT,
            created_at      TEXT NOT NULL,
            updated_at      TEXT NOT NULL
        );
    """)
    conn.commit()
    conn.close()
