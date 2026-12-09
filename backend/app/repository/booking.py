from datetime import datetime, timezone
import secrets

from fastapi import HTTPException, status
import psycopg.errors

from db.connection import get_connection, get_transaction

PORTION_MULTIPLIER = {
    "Half": 0.75,
    "Regular": 1.0,
    "Large": 1.3,
}

MEAL_TOKEN_PREFIX = {
    "breakfast": "BRK",
    "lunch": "LCH",
    "snacks": "SNK",
    "dinner": "DNR",
}


def _generate_token_code(meal_type: str) -> str:
    prefix = MEAL_TOKEN_PREFIX.get(meal_type, "MEL")
    num = 1000 + secrets.randbelow(9000)
    return f"FWR-{prefix}-{num}"


def create_booking_with_token(
    *,
    user_id: str,
    menu_id: str,
    meal_item_id: str,
    pickup_slot_id: str,
    portion: str,
    quantity: int,
    choice_notes: str,
) -> dict:
    now = datetime.now(timezone.utc)

    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                # 1. Lock menu and verify pre-order window
                cur.execute(
                    """
                    SELECT id, meal_type, title, pre_order_open_at, pre_order_close_at, status
                    FROM menus
                    WHERE id = %s
                    FOR UPDATE;
                    """,
                    (menu_id,),
                )
                menu = cur.fetchone()
                if not menu:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Menu not found",
                    )

                if (
                    menu["status"] != "open"
                    or now < menu["pre_order_open_at"]
                    or now >= menu["pre_order_close_at"]
                ):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Pre-order window is closed for this meal",
                    )

                # 2. Check duplicate active booking for (user_id, menu_id)
                cur.execute(
                    """
                    SELECT id FROM bookings
                    WHERE user_id = %s AND menu_id = %s AND status <> 'cancelled'
                    LIMIT 1;
                    """,
                    (user_id, menu_id),
                )
                if cur.fetchone():
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="You already have an active pre-order for this meal period",
                    )

                # 3. Lock meal item and check quota & portion
                cur.execute(
                    """
                    SELECT id, menu_id, name, portion_options, base_price::float8 AS base_price,
                           preorder_quota, orderable_in_advance
                    FROM meal_items
                    WHERE id = %s AND menu_id = %s
                    FOR UPDATE;
                    """,
                    (meal_item_id, menu_id),
                )
                item = cur.fetchone()
                if not item:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Meal item not found on this menu",
                    )
                if not item["orderable_in_advance"]:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="This item is only available at the counter",
                    )
                if portion not in item["portion_options"]:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Portion '{portion}' is not available for {item['name']}",
                    )

                cur.execute(
                    """
                    SELECT COALESCE(SUM(quantity), 0)::int AS booked_qty
                    FROM bookings
                    WHERE meal_item_id = %s AND status <> 'cancelled';
                    """,
                    (meal_item_id,),
                )
                item_booked = cur.fetchone()["booked_qty"]
                if item_booked + quantity > item["preorder_quota"]:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="Not enough pre-order quota remaining for this dish",
                    )

                # 4. Lock pickup slot and check capacity
                cur.execute(
                    """
                    SELECT id, menu_id, capacity
                    FROM pickup_slots
                    WHERE id = %s AND menu_id = %s
                    FOR UPDATE;
                    """,
                    (pickup_slot_id, menu_id),
                )
                slot = cur.fetchone()
                if not slot:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Pickup slot not found for this menu",
                    )

                cur.execute(
                    """
                    SELECT COALESCE(SUM(quantity), 0)::int AS slot_booked
                    FROM bookings
                    WHERE pickup_slot_id = %s AND status <> 'cancelled';
                    """,
                    (pickup_slot_id,),
                )
                slot_booked = cur.fetchone()["slot_booked"]
                if slot_booked + quantity > slot["capacity"]:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="Selected pickup slot is full",
                    )

                # 5. Insert booking + meal_token atomically
                unit_price = round(item["base_price"] * PORTION_MULTIPLIER[portion])
                total_price = float(unit_price * quantity)

                cur.execute(
                    """
                    INSERT INTO bookings (
                        user_id, menu_id, meal_item_id, pickup_slot_id,
                        portion, quantity, total_price, choice_notes, status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'ordered')
                    RETURNING id;
                    """,
                    (
                        user_id,
                        menu_id,
                        meal_item_id,
                        pickup_slot_id,
                        portion,
                        quantity,
                        total_price,
                        choice_notes.strip(),
                    ),
                )
                booking_id = cur.fetchone()["id"]

                token_code = _generate_token_code(menu["meal_type"])
                for _ in range(5):
                    cur.execute(
                        "SELECT 1 FROM meal_tokens WHERE code = %s LIMIT 1;",
                        (token_code,),
                    )
                    if not cur.fetchone():
                        break
                    token_code = _generate_token_code(menu["meal_type"])

                cur.execute(
                    """
                    INSERT INTO meal_tokens (booking_id, code, status)
                    VALUES (%s, %s, 'active');
                    """,
                    (booking_id, token_code),
                )
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate pre-order for this menu is not allowed",
        ) from exc

    return get_booking_detail_raw(str(booking_id))


def _booking_base_select() -> str:
    return """
        SELECT
            b.id,
            b.user_id,
            b.menu_id,
            m.title AS menu_title,
            m.meal_type,
            m.menu_date,
            b.meal_item_id,
            mi.name AS item_name,
            mi.artwork,
            b.portion,
            b.quantity,
            b.total_price::float8 AS total_price,
            b.choice_notes,
            b.status,
            mt.code AS token_code,
            mt.status AS token_status,
            mt.issued_at,
            mt.redeemed_at,
            b.pickup_slot_id,
            ps.label AS pickup_slot_label,
            ps.counter,
            m.pre_order_close_at AS cutoff_at,
            b.created_at,
            EXISTS (
                SELECT 1 FROM feedback f WHERE f.booking_id = b.id
            ) AS feedback_submitted,
            CASE
                WHEN b.status IN ('ordered', 'preparing', 'ready') THEN (
                    SELECT COUNT(*)::int
                    FROM bookings b2
                    WHERE b2.pickup_slot_id = b.pickup_slot_id
                      AND b2.status IN ('ordered', 'preparing', 'ready')
                      AND b2.created_at <= b.created_at
                )
                ELSE NULL
            END AS queue_position
        FROM bookings b
        JOIN menus m ON m.id = b.menu_id
        JOIN meal_items mi ON mi.id = b.meal_item_id
        JOIN pickup_slots ps ON ps.id = b.pickup_slot_id
        JOIN meal_tokens mt ON mt.booking_id = b.id
    """


def list_bookings_raw(
    *,
    user_id: str | None = None,
    status_filter: str | None = None,
) -> list[dict]:
    conditions = []
    params: list = []

    if user_id is not None:
        conditions.append("b.user_id = %s")
        params.append(user_id)
    if status_filter is not None:
        conditions.append("b.status = %s")
        params.append(status_filter)

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    query = f"""
        {_booking_base_select()}
        {where_clause}
        ORDER BY b.created_at DESC;
    """

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return cur.fetchall()


def get_booking_detail_raw(booking_id: str) -> dict | None:
    query = f"""
        {_booking_base_select()}
        WHERE b.id = %s
        LIMIT 1;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (booking_id,))
            return cur.fetchone()


def cancel_booking_with_token(booking_id: str, user_id: str) -> dict:
    now = datetime.now(timezone.utc)

    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT b.id, b.user_id, b.status, m.pre_order_close_at
                FROM bookings b
                JOIN menus m ON m.id = b.menu_id
                WHERE b.id = %s
                FOR UPDATE OF b;
                """,
                (booking_id,),
            )
            booking = cur.fetchone()
            if not booking:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Booking not found",
                )
            if str(booking["user_id"]) != str(user_id):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only cancel your own bookings",
                )
            if booking["status"] == "cancelled":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Booking is already cancelled",
                )
            if booking["status"] != "ordered":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Booking cannot be cancelled once kitchen preparation has started",
                )
            if now >= booking["pre_order_close_at"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cancellation cutoff time has passed",
                )

            cur.execute(
                """
                UPDATE bookings
                SET status = 'cancelled', updated_at = NOW()
                WHERE id = %s;
                """,
                (booking_id,),
            )
            cur.execute(
                """
                UPDATE meal_tokens
                SET status = 'invalidated'
                WHERE booking_id = %s;
                """,
                (booking_id,),
            )

    return get_booking_detail_raw(booking_id)
