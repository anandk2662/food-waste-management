"""Authoritative order fulfilment and payment lifecycle transition rules.

All API endpoints must validate transitions here so rules are never duplicated.
"""

from fastapi import HTTPException, status

# Valid fulfilment transitions
ALLOWED_FULFILMENT_TRANSITIONS: dict[str, set[str]] = {
    "pending_payment": {"ordered", "cancelled", "expired"},
    "ordered": {"accepted", "preparing", "ready", "cancelled", "no_show", "collected"},
    "accepted": {"preparing", "ready", "cancelled", "no_show"},
    "preparing": {"ready", "no_show", "collected"},
    "ready": {"collected", "no_show", "expired"},
    "collected": set(),
    "cancelled": set(),
    "expired": set(),
    "no_show": set(),
}

# Valid payment transitions (never allow failed to overwrite paid/captured)
ALLOWED_PAYMENT_TRANSITIONS: dict[str, set[str]] = {
    "pending": {"paid", "failed"},
    "failed": {"pending", "paid"},
    "paid": {"refund_pending", "refunded"},
    "refund_pending": {"refunded", "paid"},
    "refunded": set(),
}


def assert_fulfilment_transition(current_status: str, target_status: str) -> None:
    if current_status == target_status:
        return
    allowed = ALLOWED_FULFILMENT_TRANSITIONS.get(current_status, set())
    if target_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition order from '{current_status}' to '{target_status}'.",
        )


def assert_payment_transition(current_status: str, target_status: str) -> None:
    if current_status == target_status:
        return
    allowed = ALLOWED_PAYMENT_TRANSITIONS.get(current_status, set())
    if target_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition payment from '{current_status}' to '{target_status}'.",
        )


def record_status_history(
    cur,
    *,
    booking_id: str,
    from_status: str | None,
    to_status: str,
    changed_by: str | None = None,
    reason: str = "",
) -> None:
    cur.execute(
        """
        INSERT INTO order_status_history (booking_id, from_status, to_status, changed_by, reason)
        VALUES (%s, %s, %s, %s, %s);
        """,
        (booking_id, from_status, to_status, changed_by, reason.strip()),
    )
