import json
import os
import subprocess
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

PSQL_PATH = os.getenv("PSQL_PATH")
if not PSQL_PATH:
    candidates = [
        Path(r"C:\Program Files\PostgreSQL\19\bin\psql.exe"),
        Path(r"C:\Program Files\PostgreSQL\18\bin\psql.exe"),
    ]
    PSQL_PATH = str(next((path for path in candidates if path.exists()), candidates[-1]))

PG_HOST = os.getenv("PGHOST", "localhost")
PG_PORT = os.getenv("PGPORT", "5433")
PG_DATABASE = os.getenv("PGDATABASE", "event_ticket_booking")
PG_USER = os.getenv("PGUSER", "postgres")
PG_PASSWORD = os.getenv("PGPASSWORD")
if not PG_PASSWORD:
    DATABASE_URL = os.getenv("DATABASE_URL", "")
    if "://" in DATABASE_URL:
        try:
            from urllib.parse import urlparse
            parsed = urlparse(DATABASE_URL)
            PG_USER = parsed.username or PG_USER
            PG_PASSWORD = parsed.password or ""
            PG_HOST = parsed.hostname or PG_HOST
            PG_PORT = str(parsed.port or PG_PORT)
            PG_DATABASE = parsed.path.lstrip("/") or PG_DATABASE
        except ValueError:
            PG_PASSWORD = ""


def sql_string(value):
    if value is None:
        return "NULL"
    return "'" + str(value).replace("\\", "\\\\").replace("'", "''") + "'"


def run_sql(sql: str) -> str:
    if not PG_PASSWORD:
        raise RuntimeError("PostgreSQL password is not configured")

    environment = os.environ.copy()
    environment["PGPASSWORD"] = PG_PASSWORD
    process = subprocess.run(
        [
            PSQL_PATH,
            "-h", PG_HOST,
            "-p", str(PG_PORT),
            "-U", PG_USER,
            "-d", PG_DATABASE,
            "-v", "ON_ERROR_STOP=1",
            "-X",
            "-t",
            "-A",
            "-c", sql,
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=environment,
        check=False,
    )
    if process.returncode != 0:
        raise RuntimeError(process.stderr.strip() or "PostgreSQL query failed")
    return process.stdout.strip()


def query_json(sql: str):
    output = run_sql(sql)
    if not output:
        return None
    return json.loads(output)


def query_one(sql: str):
    result = query_json(sql)
    return result
