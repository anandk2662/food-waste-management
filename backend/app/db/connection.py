from contextlib import contextmanager
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from core.config import settings

pool = ConnectionPool(
    conninfo=settings.database_url,
    min_size=2,
    max_size=10,
    open=False,
    kwargs={"row_factory": dict_row},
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
