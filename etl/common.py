"""Shared helpers for the ETL scripts: database connection settings.

The connection string comes from the DATABASE_URL variable (set by docker compose) or,
without it, from backend/.env, so no password is stored in this folder.
"""
import os
import re
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import URL, Engine, make_url

ROOT = Path(__file__).resolve().parent
ENV_FILE = ROOT.parent / "backend" / ".env"
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "output"

# Source database (written by the Mansio backend) and the analytical database (written by the ETL).
WAREHOUSE_DB = "mansio_dw"


def _read_database_url() -> URL:
    raw = os.environ.get("DATABASE_URL")
    if not raw:
        text = ENV_FILE.read_text(encoding="utf-8")
        match = re.search(r'^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?', text, re.MULTILINE)
        if not match:
            raise RuntimeError(f"DATABASE_URL not found in {ENV_FILE}")
        raw = match.group(1)
    url = make_url(raw.strip())
    return url.set(drivername="mysql+pymysql", query={})


def source_engine() -> Engine:
    """Engine for the operational database that the application uses."""
    return create_engine(_read_database_url(), pool_pre_ping=True)


def server_engine() -> Engine:
    """Engine without a default schema (used to create the warehouse database)."""
    return create_engine(_read_database_url().set(database=None), pool_pre_ping=True)


def warehouse_engine() -> Engine:
    """Engine for the analytical database (data warehouse)."""
    return create_engine(_read_database_url().set(database=WAREHOUSE_DB), pool_pre_ping=True)
