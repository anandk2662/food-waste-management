"""PostgreSQL persistence for Razorpay payments, webhook idempotency & refunds."""

import json

from db.connection import get_connection, get_transaction
from services.order_lifecycle import assert_fulfilment_transition, record_status_history


def get_booking_for_payment(booking_id: str) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT b.id, b.user_id, b.status, b.payment_status, b.payment_mode,
                       b.total_price::float8 AS total_price,
                       COALESCE(NULLIF(b.total_amount_paise, 0), ROUND(b.total_price * 100)::int) AS total_amount_paise,
                       mt.code AS token_code
                FROM bookings b
                JOIN meal_tokens mt ON mt.booking_id = b.id
                WHERE b.id = %s
                LIMIT 1;
                """,
                (booking_id,),
            )
            return cur.fetchone()


def get_active_payment_for_booking(booking_id: str) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, booking_id, user_id, provider, razorpay_order_id,
                       razorpay_payment_id, amount_paise, currency, status,
                       gateway_mode, failure_reason, captured_at, created_at
                FROM payments
                WHERE booking_id = %s AND status IN ('created', 'pending', 'captured')
                ORDER BY created_at DESC
                LIMIT 1;
                """,
                (booking_id,),
            )
            return cur.fetchone()


def create_payment_attempt(
    *,
    booking_id: str,
    user_id: str,
    razorpay_order_id: str,
    amount_paise: int,
    currency: str,
    gateway_mode: str,
    idempotency_key: str | None = None,
) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            if idempotency_key:
                cur.execute(
                    """
                    SELECT id, booking_id, user_id, provider, razorpay_order_id,
                           razorpay_payment_id, amount_paise, currency, status,
                           gateway_mode, failure_reason, captured_at, created_at
                    FROM payments
                    WHERE idempotency_key = %s
                    LIMIT 1;
                    """,
                    (idempotency_key,),
                )
                existing = cur.fetchone()
                if existing:
                    return existing

            cur.execute(
                """
                INSERT INTO payments (
                    booking_id, user_id, provider, razorpay_order_id,
                    amount_paise, currency, status, gateway_mode, idempotency_key
                )
                VALUES (%s, %s, 'razorpay', %s, %s, %s, 'created', %s, %s)
                RETURNING id, booking_id, user_id, provider, razorpay_order_id,
                          razorpay_payment_id, amount_paise, currency, status,
                          gateway_mode, failure_reason, captured_at, created_at;
                """,
                (
                    booking_id,
                    user_id,
                    razorpay_order_id,
                    amount_paise,
                    currency,
                    gateway_mode,
                    idempotency_key or None,
                ),
            )
            return cur.fetchone() or {}


def get_payment_by_id(payment_id: str) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, booking_id, user_id, provider, razorpay_order_id,
                       razorpay_payment_id, amount_paise, currency, status,
                       gateway_mode, failure_reason, captured_at, created_at
                FROM payments
                WHERE id = %s
                LIMIT 1;
                """,
                (payment_id,),
            )
            return cur.fetchone()


def get_latest_payment_by_order(razorpay_order_id: str) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, booking_id, user_id, provider, razorpay_order_id,
                       razorpay_payment_id, amount_paise, currency, status,
                       gateway_mode, failure_reason, captured_at, created_at
                FROM payments
                WHERE razorpay_order_id = %s
                LIMIT 1;
                """,
                (razorpay_order_id,),
            )
            return cur.fetchone()


def mark_payment_captured(
    *,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str = "",
    actor_id: str | None = None,
) -> dict | None:
    """Atomically mark a payment captured and move booking out of pending_payment."""
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, booking_id, user_id, amount_paise, status
                FROM payments
                WHERE razorpay_order_id = %s
                FOR UPDATE;
                """,
                (razorpay_order_id,),
            )
            payment = cur.fetchone()
            if not payment:
                return None

            if payment["status"] not in ("captured", "refund_pending", "refunded"):
                cur.execute(
                    """
                    UPDATE payments
                    SET status = 'captured',
                        razorpay_payment_id = %s,
                        razorpay_signature = COALESCE(NULLIF(%s, ''), razorpay_signature),
                        captured_at = COALESCE(captured_at, NOW()),
                        updated_at = NOW()
                    WHERE id = %s;
                    """,
                    (razorpay_payment_id, razorpay_signature, payment["id"]),
                )

            cur.execute(
                "SELECT id, status, payment_status FROM bookings WHERE id = %s FOR UPDATE;",
                (payment["booking_id"],),
            )
            booking = cur.fetchone()
            if booking:
                next_booking_status = booking["status"]
                if booking["status"] == "pending_payment":
                    assert_fulfilment_transition(booking["status"], "ordered")
                    next_booking_status = "ordered"
                    record_status_history(
                        cur,
                        booking_id=str(booking["id"]),
                        from_status="pending_payment",
                        to_status="ordered",
                        changed_by=actor_id,
                        reason="Payment captured via Razorpay",
                    )

                if booking["payment_status"] not in ("paid", "refund_pending", "refunded"):
                    cur.execute(
                        """
                        UPDATE bookings
                        SET payment_status = 'paid',
                            payment_method = 'RAZORPAY',
                            status = %s,
                            updated_at = NOW()
                        WHERE id = %s;
                        """,
                        (next_booking_status, booking["id"]),
                    )

            cur.execute(
                """
                SELECT id, booking_id, user_id, provider, razorpay_order_id,
                       razorpay_payment_id, amount_paise, currency, status,
                       gateway_mode, failure_reason, captured_at, created_at
                FROM payments
                WHERE id = %s;
                """,
                (payment["id"],),
            )
            return cur.fetchone()


def mark_payment_failed(
    *,
    razorpay_order_id: str,
    razorpay_payment_id: str = "",
    failure_reason: str = "",
) -> dict | None:
    """Safely record payment failure without ever overwriting a captured/refunded payment."""
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, booking_id, status
                FROM payments
                WHERE razorpay_order_id = %s
                FOR UPDATE;
                """,
                (razorpay_order_id,),
            )
            payment = cur.fetchone()
            if not payment:
                return None

            # Out-of-order protection: never let failed overwrite captured/refunded
            if payment["status"] in ("captured", "refund_pending", "refunded"):
                cur.execute(
                    """
                    SELECT id, booking_id, user_id, provider, razorpay_order_id,
                           razorpay_payment_id, amount_paise, currency, status,
                           gateway_mode, failure_reason, captured_at, created_at
                    FROM payments
                    WHERE id = %s;
                    """,
                    (payment["id"],),
                )
                return cur.fetchone()

            cur.execute(
                """
                UPDATE payments
                SET status = 'failed',
                    razorpay_payment_id = COALESCE(NULLIF(%s, ''), razorpay_payment_id),
                    failure_reason = %s,
                    updated_at = NOW()
                WHERE id = %s;
                """,
                (razorpay_payment_id, failure_reason[:300], payment["id"]),
            )
            cur.execute(
                """
                UPDATE bookings
                SET payment_status = 'failed', updated_at = NOW()
                WHERE id = %s AND payment_status NOT IN ('paid', 'refund_pending', 'refunded');
                """,
                (payment["booking_id"],),
            )
            cur.execute(
                """
                SELECT id, booking_id, user_id, provider, razorpay_order_id,
                       razorpay_payment_id, amount_paise, currency, status,
                       gateway_mode, failure_reason, captured_at, created_at
                FROM payments
                WHERE id = %s;
                """,
                (payment["id"],),
            )
            return cur.fetchone()


def record_webhook_event(
    *,
    provider: str,
    event_id: str,
    event_type: str,
    payload: dict,
) -> bool:
    """Returns True if this is a brand-new event, False if duplicate."""
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO webhook_events (provider, event_id, event_type, payload)
                VALUES (%s, %s, %s, %s::jsonb)
                ON CONFLICT (provider, event_id) DO NOTHING
                RETURNING id;
                """,
                (provider, event_id, event_type, json.dumps(payload)),
            )
            return cur.fetchone() is not None


def get_existing_refund(payment_id: str, idempotency_key: str | None = None) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            if idempotency_key:
                cur.execute(
                    """
                    SELECT id, payment_id, booking_id, razorpay_refund_id,
                           amount_paise, status, reason, created_at
                    FROM refunds
                    WHERE idempotency_key = %s
                    LIMIT 1;
                    """,
                    (idempotency_key,),
                )
                hit = cur.fetchone()
                if hit:
                    return hit
            cur.execute(
                """
                SELECT id, payment_id, booking_id, razorpay_refund_id,
                       amount_paise, status, reason, created_at
                FROM refunds
                WHERE payment_id = %s AND status IN ('pending', 'processed')
                ORDER BY created_at DESC
                LIMIT 1;
                """,
                (payment_id,),
            )
            return cur.fetchone()


def insert_refund(
    *,
    payment_id: str,
    booking_id: str,
    razorpay_refund_id: str,
    amount_paise: int,
    status: str,
    reason: str,
    initiated_by: str,
    idempotency_key: str | None = None,
) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO refunds (
                    payment_id, booking_id, razorpay_refund_id, amount_paise,
                    status, reason, initiated_by, idempotency_key
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, payment_id, booking_id, razorpay_refund_id,
                          amount_paise, status, reason, created_at;
                """,
                (
                    payment_id,
                    booking_id,
                    razorpay_refund_id,
                    amount_paise,
                    status,
                    reason,
                    initiated_by,
                    idempotency_key or None,
                ),
            )
            refund = cur.fetchone() or {}
            next_pay_status = "refunded" if status == "processed" else "refund_pending"
            cur.execute(
                "UPDATE payments SET status = %s, updated_at = NOW() WHERE id = %s;",
                (next_pay_status, payment_id),
            )
            cur.execute(
                "UPDATE bookings SET payment_status = %s, updated_at = NOW() WHERE id = %s;",
                (next_pay_status, booking_id),
            )
            return refund


def update_refund_status(razorpay_refund_id: str, target_status: str) -> None:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE refunds
                SET status = %s, updated_at = NOW()
                WHERE razorpay_refund_id = %s
                RETURNING payment_id, booking_id;
                """,
                (target_status, razorpay_refund_id),
            )
            row = cur.fetchone()
            if not row:
                return
            if target_status == "processed":
                cur.execute(
                    "UPDATE payments SET status = 'refunded', updated_at = NOW() WHERE id = %s;",
                    (row["payment_id"],),
                )
                cur.execute(
                    "UPDATE bookings SET payment_status = 'refunded', updated_at = NOW() WHERE id = %s;",
                    (row["booking_id"],),
                )
            elif target_status == "failed":
                cur.execute(
                    "UPDATE payments SET status = 'captured', updated_at = NOW() WHERE id = %s AND status = 'refund_pending';",
                    (row["payment_id"],),
                )
                cur.execute(
                    "UPDATE bookings SET payment_status = 'paid', updated_at = NOW() WHERE id = %s AND payment_status = 'refund_pending';",
                    (row["booking_id"],),
                )


def list_reconciliation_rows(limit: int = 100) -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.id, p.booking_id, mt.code AS token_code,
                       b.status AS booking_status,
                       b.payment_status AS booking_payment_status,
                       p.razorpay_order_id, p.razorpay_payment_id,
                       p.amount_paise, p.status AS payment_status,
                       p.gateway_mode, p.failure_reason,
                       p.captured_at, p.created_at
                FROM payments p
                JOIN bookings b ON b.id = p.booking_id
                JOIN meal_tokens mt ON mt.booking_id = b.id
                ORDER BY p.created_at DESC
                LIMIT %s;
                """,
                (limit,),
            )
            return cur.fetchall()
