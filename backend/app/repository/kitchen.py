"""Kitchen demand/production and meal-token verification & collection."""

from datetime import date

from fastapi import HTTPException, status

from db.connection import get_connection, get_transaction
from repository.stock import STOCK_SELECT, consumed_qty, lock_item_stock, with_remaining


# ---------- Production / demand ----------
def list_production(menu_date: date) -> list[dict]:
    query = f"""
        {STOCK_SELECT}
        WHERE m.menu_date = %s AND m.status <> 'cancelled'
        ORDER BY
            CASE m.meal_type
                WHEN 'breakfast' THEN 1 WHEN 'lunch' THEN 2
                WHEN 'snacks' THEN 3 WHEN 'dinner' THEN 4 ELSE 5
            END,
            mi.created_at, mi.name;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (menu_date,))
            return [with_remaining(r) for r in cur.fetchall()]


def upsert_production(meal_item_id: str, planned_qty: int, prepared_qty: int, actor_id: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            stock = lock_item_stock(cur, meal_item_id)
            used = consumed_qty(stock)
            if prepared_qty < used:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Prepared quantity cannot be below what is already served, wasted or redistributed ({used}).",
                )
            cur.execute(
                """
                INSERT INTO production_records (meal_item_id, planned_qty, prepared_qty, updated_by, updated_at)
                VALUES (%s, %s, %s, %s, NOW())
                ON CONFLICT (meal_item_id) DO UPDATE
                    SET planned_qty = EXCLUDED.planned_qty,
                        prepared_qty = EXCLUDED.prepared_qty,
                        updated_by = EXCLUDED.updated_by,
                        updated_at = NOW();
                """,
                (meal_item_id, planned_qty, prepared_qty, actor_id),
            )
            return lock_item_stock(cur, meal_item_id)


# ---------- Tokens ----------
TOKEN_SELECT = """
    SELECT
        b.id,
        b.user_id,
        mt.code AS token_code,
        u.name AS customer_name,
        u.role AS customer_role,
        u.institutional_id,
        mi.name AS item_name,
        b.portion,
        b.quantity,
        b.total_price::float8 AS total_price,
        b.payment_mode,
        b.payment_status,
        ps.label AS pickup_slot,
        ps.counter,
        COALESCE(b.rack_slot, 'Unassigned') AS rack_slot,
        CASE WHEN a.outcome = 'no-show' THEN 'no-show' ELSE b.status END AS status,
        mt.status AS token_status,
        mt.issued_at,
        mt.redeemed_at,
        m.menu_date,
        m.meal_type
    FROM bookings b
    JOIN users u ON u.id = b.user_id
    JOIN meal_tokens mt ON mt.booking_id = b.id
    JOIN meal_items mi ON mi.id = b.meal_item_id
    JOIN pickup_slots ps ON ps.id = b.pickup_slot_id
    JOIN menus m ON m.id = b.menu_id
    LEFT JOIN attendance a ON a.booking_id = b.id
"""


def list_tokens(menu_date: date) -> list[dict]:
    query = f"""
        {TOKEN_SELECT}
        WHERE m.menu_date = %s AND b.status <> 'cancelled'
        ORDER BY ps.window_start, mt.issued_at;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (menu_date,))
            return cur.fetchall()


def _get_token(cur, booking_id: str) -> dict | None:
    cur.execute(f"{TOKEN_SELECT} WHERE b.id = %s;", (booking_id,))
    return cur.fetchone()


def get_token_by_code(code: str) -> dict | None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(f"{TOKEN_SELECT} WHERE UPPER(mt.code) = %s;", (code,))
            return cur.fetchone()


def update_token_status(booking_id: str, new_status: str, actor_id: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT b.status, a.outcome
                FROM bookings b
                LEFT JOIN attendance a ON a.booking_id = b.id
                WHERE b.id = %s
                FOR UPDATE OF b;
                """,
                (booking_id,),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
            if row["status"] == "cancelled":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="This booking was cancelled; its token is invalid",
                )
            if row["status"] == "collected":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Token already redeemed",
                )
            if row["outcome"] == "no-show":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Booking already marked as no-show",
                )

            if new_status in ("preparing", "ready"):
                cur.execute(
                    "UPDATE bookings SET status = %s, updated_at = NOW() WHERE id = %s;",
                    (new_status, booking_id),
                )
            elif new_status == "collected":
                cur.execute(
                    "UPDATE bookings SET status = 'collected', payment_status = 'paid', updated_at = NOW() WHERE id = %s;",
                    (booking_id,),
                )
                cur.execute(
                    "UPDATE meal_tokens SET status = 'redeemed', redeemed_at = NOW() WHERE booking_id = %s;",
                    (booking_id,),
                )
                _record_attendance(cur, booking_id, "collected", actor_id)
            else:  # no-show
                cur.execute(
                    "UPDATE meal_tokens SET status = 'invalidated' WHERE booking_id = %s;",
                    (booking_id,),
                )
                _record_attendance(cur, booking_id, "no-show", actor_id)

            return _get_token(cur, booking_id) or {}


def _record_attendance(cur, booking_id: str, outcome: str, actor_id: str) -> None:
    cur.execute(
        """
        INSERT INTO attendance (booking_id, outcome, recorded_by)
        VALUES (%s, %s, %s)
        ON CONFLICT (booking_id) DO UPDATE
            SET outcome = EXCLUDED.outcome,
                recorded_by = EXCLUDED.recorded_by,
                recorded_at = NOW();
        """,
        (booking_id, outcome, actor_id),
    )
