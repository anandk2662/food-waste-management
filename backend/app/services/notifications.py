import logging

from repository.notifications import (
    create_notification_record,
    list_notifications_raw,
    mark_all_notifications_read_raw,
)

logger = logging.getLogger(__name__)


def notify_user(
    *,
    user_id: str | None,
    notif_type: str,
    title: str,
    message: str,
) -> None:
    """Create a user notification; never fail the primary booking/kitchen flow."""
    if not user_id:
        return
    try:
        create_notification_record(
            user_id=str(user_id),
            notif_type=notif_type,
            title=title,
            message=message,
        )
    except Exception as exc:  # pragma: no cover - defensive fallback
        logger.warning("Could not write notification for %s: %s", user_id, exc)


def list_user_notifications(user_id: str) -> list[dict]:
    return list_notifications_raw(user_id)


def mark_all_read(user_id: str) -> dict:
    updated = mark_all_notifications_read_raw(user_id)
    return {"marked_read": updated}
