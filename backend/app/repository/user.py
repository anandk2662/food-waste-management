from fastapi import HTTPException, status
import psycopg.errors

from db.connection import get_connection


def get_user_by_identifier(identifier: str) -> dict | None:
    query = """
        SELECT
            id,
            institutional_id,
            name,
            email,
            password_hash,
            role,
            department,
            is_active
        FROM users
        WHERE institutional_id = %s
           OR LOWER(email) = LOWER(%s)
        LIMIT 1;
    """

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (identifier.strip(), identifier.strip()))
            return cur.fetchone()


def get_user_by_id(user_id: str) -> dict | None:
    query = """
        SELECT
            id,
            institutional_id,
            name,
            email,
            role,
            department,
            is_active
        FROM users
        WHERE id = %s
        LIMIT 1;
    """

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (user_id,))
            return cur.fetchone()


def create_user_record(
    *,
    institutional_id: str,
    name: str,
    email: str,
    password_hash: str,
    role: str,
    department: str,
) -> dict:
    query = """
        INSERT INTO users (
            institutional_id, name, email, password_hash, role, department, is_active
        )
        VALUES (%s, %s, %s, %s, %s, %s, TRUE)
        RETURNING
            id,
            institutional_id,
            name,
            email,
            role,
            department,
            is_active,
            created_at;
    """
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    query,
                    (
                        institutional_id.strip(),
                        name.strip(),
                        email.strip().lower(),
                        password_hash,
                        role,
                        department.strip(),
                    ),
                )
                row = cur.fetchone()
            conn.commit()
            return row
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this institutional ID or email already exists",
        ) from exc


def list_users_raw(
    *,
    role_filter: str | None = None,
    search: str | None = None,
) -> list[dict]:
    conditions: list[str] = []
    params: list = []

    if role_filter:
        conditions.append("role = %s")
        params.append(role_filter)

    if search and search.strip():
        like = f"%{search.strip()}%"
        conditions.append(
            "(institutional_id ILIKE %s OR name ILIKE %s OR email ILIKE %s)"
        )
        params.extend([like, like, like])

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    query = f"""
        SELECT
            id,
            institutional_id,
            name,
            email,
            role,
            department,
            is_active,
            created_at
        FROM users
        {where_clause}
        ORDER BY created_at DESC, name ASC;
    """

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return cur.fetchall()


def update_user_status_raw(user_id: str, is_active: bool) -> dict | None:
    query = """
        UPDATE users
        SET is_active = %s, updated_at = NOW()
        WHERE id = %s
        RETURNING
            id,
            institutional_id,
            name,
            email,
            role,
            department,
            is_active,
            created_at;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (is_active, user_id))
            row = cur.fetchone()
        conn.commit()
        return row
