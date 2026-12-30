"""Structured PostgreSQL audit logger for sensitive operational & security actions."""

import json
import logging

from db.connection import get_transaction

logger = logging.getLogger(__name__)


def record_audit_log(
    *,
    actor_id: str | None,
    actor_role: str,
    action: str,
    entity_type: str,
    entity_id: str = "",
    details: dict | None = None,
    cur=None,
) -> None:
    payload = json.dumps(details or {})
    sql = """
        INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, details)
        VALUES (%s, %s, %s, %s, %s, %s::jsonb);
    """
    params = (actor_id, actor_role, action, entity_type, str(entity_id), payload)

    if cur is not None:
        cur.execute(sql, params)
        return

    try:
        with get_transaction() as conn:
            with conn.cursor() as local_cur:
                local_cur.execute(sql, params)
    except Exception as exc:  # pragma: no cover - defensive logging guard
        logger.warning("Failed to record audit log (%s): %s", action, exc)
