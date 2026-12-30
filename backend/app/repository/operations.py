"""Counter orders, waste records, redistribution records and analytics queries."""

from fastapi import HTTPException, status

from db.connection import get_connection, get_transaction
from repository.stock import lock_item_stock


def _ensure_stock(stock: dict, quantity: int, action: str) -> None:
    if quantity > stock["remaining_qty"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot {action} {quantity} {stock['unit']} of {stock['name']}: "
                f"only {stock['remaining_qty']} remaining."
            ),
        )


# ---------- Counter orders ----------
COUNTER_ORDER_SELECT = """
    SELECT
        co.id,
        'CNT-' || co.order_no AS order_number,
        COALESCE(co.pickup_token, 'WLK-' || co.order_no) AS pickup_token,
        co.status,
        co.total_amount::float8 AS total_amount,
        COALESCE(NULLIF(co.total_amount_paise, 0), ROUND(co.total_amount * 100)::int) AS total_amount_paise,
        COALESCE(co.payment_method, 'CASH') AS payment_method,
        COALESCE(co.payment_status, 'paid') AS payment_status,
        co.created_at,
        COALESCE(u.name, '') AS created_by,
        COALESCE(
            json_agg(
                json_build_object(
                    'item_id', coi.meal_item_id,
                    'name', mi.name,
                    'quantity', coi.quantity,
                    'price', coi.unit_price::float8
                )
                ORDER BY mi.name
            ),
            '[]'::json
        ) AS items
    FROM counter_orders co
    LEFT JOIN users u ON u.id = co.created_by
    JOIN counter_order_items coi ON coi.counter_order_id = co.id
    JOIN meal_items mi ON mi.id = coi.meal_item_id
"""


def list_counter_orders(limit: int = 50) -> list[dict]:
    query = f"""
        {COUNTER_ORDER_SELECT}
        GROUP BY co.id, u.name
        ORDER BY co.created_at DESC
        LIMIT %s;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (limit,))
            return cur.fetchall()


def _get_counter_order(cur, order_id: str) -> dict:
    cur.execute(
        f"{COUNTER_ORDER_SELECT} WHERE co.id = %s GROUP BY co.id, u.name;",
        (order_id,),
    )
    return cur.fetchone() or {}


def create_counter_order(
    lines: list[tuple[str, int]],
    actor_id: str,
    payment_method: str = "CASH",
    payment_confirmed: bool = True,
    idempotency_key: str | None = None,
) -> dict:
    # Merge duplicate lines; lock in a stable order to avoid deadlocks.
    merged: dict[str, int] = {}
    for item_id, qty in lines:
        merged[item_id] = merged.get(item_id, 0) + qty

    with get_transaction() as conn:
        with conn.cursor() as cur:
            if idempotency_key:
                cur.execute(
                    "SELECT id FROM counter_orders WHERE idempotency_key = %s LIMIT 1;",
                    (idempotency_key,),
                )
                existing = cur.fetchone()
                if existing:
                    return _get_counter_order(cur, existing["id"])

            priced: list[tuple[str, int, float]] = []
            for item_id in sorted(merged):
                stock = lock_item_stock(cur, item_id)
                _ensure_stock(stock, merged[item_id], "sell")
                priced.append((item_id, merged[item_id], stock["price"]))

            total_paise = sum(qty * round(price * 100) for _, qty, price in priced)
            total = total_paise / 100.0
            pay_status = "paid" if payment_confirmed else "pending"
            cur.execute(
                """
                INSERT INTO counter_orders (
                    status, total_amount, total_amount_paise,
                    payment_method, payment_status, payment_confirmed_by,
                    paid_at, created_by, idempotency_key
                )
                VALUES (
                    'preparing', %s, %s,
                    %s, %s, CASE WHEN %s THEN %s::uuid ELSE NULL END,
                    CASE WHEN %s THEN NOW() ELSE NULL END, %s, %s
                )
                RETURNING id, order_no;
                """,
                (
                    total,
                    total_paise,
                    payment_method,
                    pay_status,
                    payment_confirmed,
                    actor_id,
                    payment_confirmed,
                    actor_id,
                    idempotency_key or None,
                ),
            )
            inserted = cur.fetchone()
            order_id = inserted["id"]
            pickup_token = f"WLK-{inserted['order_no']}"
            cur.execute(
                "UPDATE counter_orders SET pickup_token = %s WHERE id = %s;",
                (pickup_token, order_id),
            )
            for item_id, qty, price in priced:
                cur.execute(
                    """
                    INSERT INTO counter_order_items (counter_order_id, meal_item_id, quantity, unit_price)
                    VALUES (%s, %s, %s, %s);
                    """,
                    (order_id, item_id, qty, price),
                )
            return _get_counter_order(cur, order_id)


def advance_counter_order(order_id: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT status FROM counter_orders WHERE id = %s FOR UPDATE;", (order_id,))
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Counter order not found")
            next_status = {"preparing": "ready", "ready": "collected"}.get(row["status"])
            if not next_status:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Order is already collected",
                )
            cur.execute(
                "UPDATE counter_orders SET status = %s, updated_at = NOW() WHERE id = %s;",
                (next_status, order_id),
            )
            return _get_counter_order(cur, order_id)


def set_counter_order_status(order_id: str, target_status: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT status FROM counter_orders WHERE id = %s FOR UPDATE;", (order_id,))
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Counter order not found")
            if row["status"] == "collected":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Collected counter orders cannot change status",
                )
            cur.execute(
                "UPDATE counter_orders SET status = %s, updated_at = NOW() WHERE id = %s;",
                (target_status, order_id),
            )
            return _get_counter_order(cur, order_id)


# ---------- Waste ----------
WASTE_SELECT = """
    SELECT
        w.id,
        w.meal_item_id AS item_id,
        mi.name AS item_name,
        m.meal_type AS meal_period,
        w.quantity,
        mi.unit,
        w.reason,
        COALESCE(u.name, '') AS recorded_by,
        w.recorded_at
    FROM waste_records w
    JOIN meal_items mi ON mi.id = w.meal_item_id
    JOIN menus m ON m.id = mi.menu_id
    LEFT JOIN users u ON u.id = w.recorded_by
"""


def list_waste(limit: int = 100) -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(f"{WASTE_SELECT} ORDER BY w.recorded_at DESC LIMIT %s;", (limit,))
            return cur.fetchall()


def create_waste(meal_item_id: str, quantity: int, reason: str, actor_id: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            _ensure_stock(lock_item_stock(cur, meal_item_id), quantity, "record waste of")
            cur.execute(
                """
                INSERT INTO waste_records (meal_item_id, quantity, reason, recorded_by)
                VALUES (%s, %s, %s, %s)
                RETURNING id;
                """,
                (meal_item_id, quantity, reason, actor_id),
            )
            new_id = cur.fetchone()["id"]
            cur.execute(f"{WASTE_SELECT} WHERE w.id = %s;", (new_id,))
            return cur.fetchone()


# ---------- Redistribution ----------
REDISTRIBUTION_SELECT = """
    SELECT
        r.id,
        r.meal_item_id AS item_id,
        mi.name AS item_name,
        r.quantity,
        mi.unit,
        r.destination,
        COALESCE(u.name, '') AS recorded_by,
        r.recorded_at
    FROM redistribution_records r
    JOIN meal_items mi ON mi.id = r.meal_item_id
    LEFT JOIN users u ON u.id = r.recorded_by
"""


def list_redistribution(limit: int = 100) -> list[dict]:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"{REDISTRIBUTION_SELECT} ORDER BY r.recorded_at DESC LIMIT %s;",
                (limit,),
            )
            return cur.fetchall()


def create_redistribution(meal_item_id: str, quantity: int, destination: str, actor_id: str) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            _ensure_stock(lock_item_stock(cur, meal_item_id), quantity, "redistribute")
            cur.execute(
                """
                INSERT INTO redistribution_records (meal_item_id, quantity, destination, recorded_by)
                VALUES (%s, %s, %s, %s)
                RETURNING id;
                """,
                (meal_item_id, quantity, destination.strip(), actor_id),
            )
            new_id = cur.fetchone()["id"]
            cur.execute(f"{REDISTRIBUTION_SELECT} WHERE r.id = %s;", (new_id,))
            return cur.fetchone()


# ---------- Analytics ----------
def waste_trend(days: int) -> list[dict]:
    """Prepared vs wasted quantities per menu date for the last `days` days."""
    query = """
        SELECT
            to_char(d, 'Dy') AS day,
            d::date AS date,
            COALESCE((
                SELECT SUM(pr.prepared_qty)
                FROM production_records pr
                JOIN meal_items mi ON mi.id = pr.meal_item_id
                JOIN menus m ON m.id = mi.menu_id
                WHERE m.menu_date = d::date
            ), 0)::int AS prepared,
            COALESCE((
                SELECT SUM(w.quantity)
                FROM waste_records w
                JOIN meal_items mi ON mi.id = w.meal_item_id
                JOIN menus m ON m.id = mi.menu_id
                WHERE m.menu_date = d::date
            ), 0)::int AS wasted
        FROM generate_series((CURRENT_DATE - (%s::int - 1))::timestamp, CURRENT_DATE::timestamp, INTERVAL '1 day') AS d
        ORDER BY d;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (days,))
            return cur.fetchall()
