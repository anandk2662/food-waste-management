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


def _insert_single_booking_in_tx(
    cur,
    *,
    now: datetime,
    user_id: str,
    menu_id: str,
    meal_item_id: str,
    pickup_slot_id: str,
    portion: str,
    quantity: int,
    choice_notes: str,
    payment_mode: str,
) -> str:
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

    # 2. Lock meal item and check quota & portion
    cur.execute(
        """
        SELECT id, menu_id, name, portion_options, base_price::float8 AS base_price,
               preorder_quota, orderable_in_advance, is_available, surplus_discount_pct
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
    if not item.get("is_available", True):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{item['name']} is currently marked unavailable",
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

    # Anti-prank cap: limit total active items a single user can hold in one meal period.
    cur.execute(
        """
        SELECT COALESCE(SUM(quantity), 0)::int AS user_active_qty
        FROM bookings
        WHERE user_id = %s AND menu_id = %s AND status IN ('ordered', 'preparing', 'ready');
        """,
        (user_id, menu_id),
    )
    user_active_qty = cur.fetchone()["user_active_qty"]
    if user_active_qty + quantity > 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Anti-prank cap reached: maximum 6 pre-ordered portions allowed per meal period",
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
            detail=f"Not enough pre-order quota remaining for {item['name']}",
        )

    # 3. Lock pickup slot and check capacity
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

    # 4. Insert booking + meal_token atomically
    discount_pct = int(item.get("surplus_discount_pct") or 0)
    raw_unit_price = item["base_price"] * PORTION_MULTIPLIER[portion]
    unit_price = round(raw_unit_price * (100 - discount_pct) / 100)
    total_price = float(unit_price * quantity)
    payment_status = "paid" if payment_mode == "online" else "pending"

    cur.execute(
        """
        INSERT INTO bookings (
            user_id, menu_id, meal_item_id, pickup_slot_id,
            portion, quantity, total_price, payment_mode, payment_status,
            choice_notes, status
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'ordered')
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
            payment_mode,
            payment_status,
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
    return str(booking_id)


def create_booking_with_token(
    *,
    user_id: str,
    menu_id: str,
    meal_item_id: str,
    pickup_slot_id: str,
    portion: str,
    quantity: int,
    choice_notes: str,
    payment_mode: str = "pay_at_counter",
) -> dict:
    now = datetime.now(timezone.utc)
    with get_transaction() as conn:
        with conn.cursor() as cur:
            booking_id = _insert_single_booking_in_tx(
                cur,
                now=now,
                user_id=user_id,
                menu_id=menu_id,
                meal_item_id=meal_item_id,
                pickup_slot_id=pickup_slot_id,
                portion=portion,
                quantity=quantity,
                choice_notes=choice_notes,
                payment_mode=payment_mode,
            )
    return get_booking_detail_raw(booking_id) or {}


def create_cart_bookings_with_tokens(
    *,
    user_id: str,
    items: list[dict],
    payment_mode: str = "pay_at_counter",
) -> list[dict]:
    now = datetime.now(timezone.utc)
    created_ids: list[str] = []
    with get_transaction() as conn:
        with conn.cursor() as cur:
            for line in items:
                booking_id = _insert_single_booking_in_tx(
                    cur,
                    now=now,
                    user_id=user_id,
                    menu_id=str(line["menu_id"]),
                    meal_item_id=str(line["meal_item_id"]),
                    pickup_slot_id=str(line["pickup_slot_id"]),
                    portion=line["portion"],
                    quantity=line["quantity"],
                    choice_notes=line.get("choice_notes", ""),
                    payment_mode=payment_mode,
                )
                created_ids.append(booking_id)
    results = [get_booking_detail_raw(bid) for bid in created_ids]
    return [r for r in results if r is not None]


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
            b.payment_mode,
            b.payment_status,
            b.choice_notes,
            b.status,
            mt.code AS token_code,
            mt.status AS token_status,
            mt.issued_at,
            mt.redeemed_at,
            b.pickup_slot_id,
            ps.label AS pickup_slot_label,
            ps.counter,
            b.rack_slot,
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


def assign_booking_rack(booking_id: str, rack_slot: str) -> dict:
    """Atomically reserve or update a packed order's physical storage location."""
    rack_slot = rack_slot.strip()
    if not rack_slot:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rack/shelf slot cannot be blank",
        )

    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, status
                FROM bookings
                WHERE id = %s
                FOR UPDATE;
                """,
                (booking_id,),
            )
            booking = cur.fetchone()
            if not booking:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Booking not found",
                )
            if booking["status"] in ("cancelled", "collected"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot assign rack for a {booking['status']} booking",
                )

            cur.execute(
                """
                UPDATE bookings
                SET rack_slot = %s,
                    status = CASE
                        WHEN status IN ('ordered', 'preparing') THEN 'ready'
                        ELSE status
                    END,
                    updated_at = NOW()
                WHERE id = %s;
                """,
                (rack_slot, booking_id),
            )

    return get_booking_detail_raw(booking_id)


def verify_booking_qr(
    qr_payload: str,
    actor_id: str | None = None,
    preview_only: bool = False,
    confirm_payment: bool = True,
) -> dict:
    """
    Look up or redeem a pickup token inside one transaction.

    Locking the token and booking together prevents two simultaneous scanners
    from redeeming the same order. All state changes commit together.
    """
    value = qr_payload.strip()
    if value.upper().startswith("VERDANT:"):
        parts = value.split(":")
        if len(parts) < 2:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="QR payload is invalid",
            )
        token_code = parts[1].strip().upper()
    else:
        token_code = value.upper()

    if not token_code:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR payload is invalid",
        )

    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    mt.id AS token_id,
                    mt.code AS token_code,
                    mt.status AS token_status,
                    b.id AS booking_id,
                    b.user_id,
                    b.status AS booking_status,
                    b.portion,
                    b.quantity,
                    b.total_price::float8 AS total_price,
                    b.payment_mode,
                    b.payment_status,
                    b.choice_notes,
                    b.rack_slot,
                    u.name AS student_name,
                    u.institutional_id,
                    u.role,
                    mi.name AS item_name,
                    ps.label AS pickup_slot_label,
                    ps.counter
                FROM meal_tokens mt
                JOIN bookings b ON b.id = mt.booking_id
                JOIN users u ON u.id = b.user_id
                JOIN meal_items mi ON mi.id = b.meal_item_id
                JOIN pickup_slots ps ON ps.id = b.pickup_slot_id
                WHERE UPPER(mt.code) = %s
                FOR UPDATE OF mt, b;
                """,
                (token_code,),
            )
            record = cur.fetchone()
            if not record:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="QR token not found",
                )

            if (
                record["token_status"] == "invalidated"
                or record["booking_status"] == "cancelled"
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="This token is cancelled or invalidated",
                )

            if (
                record["token_status"] == "redeemed"
                or record["booking_status"] == "collected"
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This QR token has already been redeemed",
                )

            if preview_only:
                return {
                    "booking_id": record["booking_id"],
                    "user_id": record["user_id"],
                    "token_code": record["token_code"],
                    "student_name": record["student_name"],
                    "institutional_id": record["institutional_id"],
                    "role": record["role"],
                    "item_name": record["item_name"],
                    "portion": record["portion"],
                    "quantity": record["quantity"],
                    "total_price": record["total_price"],
                    "payment_mode": record["payment_mode"],
                    "payment_status": record["payment_status"],
                    "pickup_slot_label": record["pickup_slot_label"],
                    "choice_notes": record["choice_notes"],
                    "counter": record["counter"],
                    "rack_slot": record["rack_slot"],
                    "redeemed_at": None,
                }

            if record["payment_status"] == "pending" and not confirm_payment:
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail=f"Collect ₹{record['total_price']:.0f} at counter before pickup.",
                )

            cur.execute(
                """
                UPDATE meal_tokens
                SET status = 'redeemed', redeemed_at = NOW()
                WHERE id = %s
                RETURNING redeemed_at;
                """,
                (record["token_id"],),
            )
            redeemed_at = cur.fetchone()["redeemed_at"]

            cur.execute(
                """
                UPDATE bookings
                SET status = 'collected', payment_status = 'paid', updated_at = NOW()
                WHERE id = %s;
                """,
                (record["booking_id"],),
            )

            cur.execute(
                """
                INSERT INTO attendance (booking_id, outcome, recorded_by, recorded_at)
                VALUES (%s, 'collected', %s, NOW())
                ON CONFLICT (booking_id) DO UPDATE
                    SET outcome = 'collected',
                        recorded_by = COALESCE(EXCLUDED.recorded_by, attendance.recorded_by),
                        recorded_at = NOW();
                """,
                (record["booking_id"], actor_id),
            )

    return {
        "booking_id": record["booking_id"],
        "user_id": record["user_id"],
        "token_code": record["token_code"],
        "student_name": record["student_name"],
        "institutional_id": record["institutional_id"],
        "role": record["role"],
        "item_name": record["item_name"],
        "portion": record["portion"],
        "quantity": record["quantity"],
        "total_price": record["total_price"],
        "payment_mode": record["payment_mode"],
        "payment_status": "paid",
        "pickup_slot_label": record["pickup_slot_label"],
        "choice_notes": record["choice_notes"],
        "counter": record["counter"],
        "rack_slot": record["rack_slot"],
        "redeemed_at": redeemed_at,
    }
