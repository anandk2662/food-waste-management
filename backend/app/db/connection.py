from contextlib import contextmanager
from pathlib import Path
import psycopg
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from core.config import settings

MIGRATIONS_DIR = Path(__file__).resolve().parents[3] / "database" / "migrations"

# Application query pool uses Neon's pooled (-pooler) DATABASE_URL with
# prepare_threshold=None so PgBouncer transaction pooling never collides on
# cached prepared statements, and min_size=0 allows idle compute scale-to-zero.
pool = ConnectionPool(
    conninfo=settings.database_url,
    min_size=0,
    max_size=10,
    max_lifetime=300,
    check=ConnectionPool.check_connection,
    open=False,
    kwargs={
        "row_factory": dict_row,
        "prepare_threshold": None,
        "connect_timeout": 10,
    },
)


def ensure_schema() -> None:
    """Apply idempotent SQL migrations via direct unpooled Postgres connection."""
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
                for sql_file in sql_files:
                    cur.execute(sql_file.read_text(encoding="utf-8"))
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
