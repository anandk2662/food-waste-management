from db.connection import get_connection


def create_notification_record(
    *,
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
) -> None:
    query = """
        INSERT INTO notifications (user_id, type, title, message)
        VALUES (%s, %s, %s, %s);
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (user_id, notif_type, title, message))
        conn.commit()


def list_notifications_raw(user_id: str, limit: int = 50) -> list[dict]:
    query = """
        SELECT id, type, title, message, is_read, sent_at
        FROM notifications
        WHERE user_id = %s
        ORDER BY sent_at DESC
        LIMIT %s;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (user_id, limit))
            return cur.fetchall()


def mark_all_notifications_read_raw(user_id: str) -> int:
    query = """
        UPDATE notifications
        SET is_read = TRUE
        WHERE user_id = %s AND is_read = FALSE;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (user_id,))
            count = cur.rowcount
        conn.commit()
        return count
