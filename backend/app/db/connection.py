from contextlib import contextmanager
import logging
from pathlib import Path
import psycopg
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from core.config import settings

logger = logging.getLogger(__name__)
MIGRATIONS_DIR = Path(__file__).resolve().parents[3] / "database" / "migrations"

# Application query pool uses Neon's pooled (-pooler) DATABASE_URL with
# prepare_threshold=None so PgBouncer transaction pooling never collides on
# cached prepared statements. min_size=1 keeps one warm connection so
# logins don't hit an 8s cold handshake; per-query SELECT 1 check is omitted
# to cut remote RTT latency in half.
pool = ConnectionPool(
    conninfo=settings.database_url,
    min_size=1,
    max_size=10,
    max_idle=240,
    max_lifetime=300,
    reconnect_timeout=5.0,
    open=False,
    kwargs={
        "row_factory": dict_row,
        "prepare_threshold": None,
        "connect_timeout": 10,
    },
)


def warm_pool() -> None:
    """Pre-warm one pooled Neon connection in the background at startup."""
    try:
        with pool.connection() as conn:
            conn.execute("SELECT 1;")
    except Exception as exc:  # pragma: no cover - defensive warmup guard
        logger.debug("Background pool warmup deferred: %s", exc)


def ensure_schema() -> None:
    """Apply pending SQL migrations once via direct unpooled Postgres connection."""
    if not MIGRATIONS_DIR.exists():
        return
    sql_files = sorted(MIGRATIONS_DIR.glob("*.sql"))
    if not sql_files:
        return
    with psycopg.connect(
        settings.migration_database_url,
        row_factory=dict_row,
        connect_timeout=15,
    ) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS schema_migrations (
                        filename TEXT PRIMARY KEY,
                        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );
                    """
                )
                cur.execute("SELECT filename FROM schema_migrations;")
                applied = {row["filename"] for row in cur.fetchall()}

                for sql_file in sql_files:
                    if sql_file.name in applied:
                        continue
                    cur.execute(sql_file.read_text(encoding="utf-8"))
                    cur.execute(
                        "INSERT INTO schema_migrations (filename) VALUES (%s) ON CONFLICT DO NOTHING;",
                        (sql_file.name,),
                    )
                cur.execute(
                    """
                    INSERT INTO production_records (meal_item_id, planned_qty, prepared_qty)
                    SELECT mi.id, mi.preorder_quota + 10, mi.preorder_quota + 10
                    FROM meal_items mi
                    ON CONFLICT (meal_item_id) DO NOTHING;
                    """
                )


@contextmanager
def get_connection():
    with pool.connection() as conn:
        yield conn


@contextmanager
def get_transaction():
    with pool.connection() as conn:
        with conn.transaction():
            yield conn
