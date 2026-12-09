from datetime import date, datetime

from fastapi import HTTPException, status
import psycopg.errors

from db.connection import get_connection, get_transaction


def set_menu_status(menu_id: str, new_status: str) -> bool:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE menus SET status = %s, updated_at = NOW() WHERE id = %s RETURNING id;",
                (new_status, menu_id),
            )
            return cur.fetchone() is not None


def update_menu_fields(
    menu_id: str,
    *,
    title: str | None = None,
    open_at: datetime | None = None,
    close_at: datetime | None = None,
    status_val: str | None = None,
) -> bool:
    sets: list[str] = ["updated_at = NOW()"]
    params: list = []
    if title is not None:
        sets.append("title = %s")
        params.append(title.strip())
    if open_at is not None:
        sets.append("pre_order_open_at = %s")
        params.append(open_at)
    if close_at is not None:
        sets.append("pre_order_close_at = %s")
        params.append(close_at)
    if status_val is not None:
        sets.append("status = %s")
        params.append(status_val)
    params.append(menu_id)

    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"UPDATE menus SET {', '.join(sets)} WHERE id = %s RETURNING id;",
                params,
            )
            return cur.fetchone() is not None


def cancel_or_remove_menu(menu_id: str) -> bool:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM menus WHERE id = %s FOR UPDATE;", (menu_id,))
            if not cur.fetchone():
                return False
            cur.execute(
                """
                SELECT COUNT(*)::int AS active_count
                FROM bookings
                WHERE menu_id = %s AND status IN ('ordered', 'preparing', 'ready');
                """,
                (menu_id,),
            )
            if cur.fetchone()["active_count"] > 0:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Cannot remove a menu with active pre-orders",
                )
            cur.execute(
                "UPDATE menus SET status = 'cancelled', updated_at = NOW() WHERE id = %s;",
                (menu_id,),
            )
            return True


def create_menu_from_template(
    *,
    menu_date: date,
    meal_type: str,
    title: str,
    open_at: datetime,
    close_at: datetime,
) -> str:
    """Create a menu and copy dishes + pickup slots from the latest earlier menu of
    the same meal type (there is no per-dish editor in the UI yet)."""
    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO menus (menu_date, meal_type, title, pre_order_open_at, pre_order_close_at, status)
                    VALUES (%s, %s, %s, %s, %s, 'open')
                    RETURNING id;
                    """,
                    (menu_date, meal_type, title.strip(), open_at, close_at),
                )
                new_id = cur.fetchone()["id"]

                cur.execute(
                    """
                    SELECT m.id, m.menu_date
                    FROM menus m
                    WHERE m.meal_type = %s AND m.id <> %s
                      AND EXISTS (SELECT 1 FROM meal_items mi WHERE mi.menu_id = m.id)
                    ORDER BY m.menu_date DESC
                    LIMIT 1;
                    """,
                    (meal_type, new_id),
                )
                source = cur.fetchone()
                if source:
                    cur.execute(
                        """
                        INSERT INTO meal_items (
                            menu_id, name, watermark, subtitle, description, category, artwork,
                            card_bg, portion_options, unit, base_price, counter_price, calories,
                            dietary_tag, prep_tag, preorder_quota, orderable_in_advance, rating,
                            review_count, waste_saved_pct
                        )
                        SELECT
                            %s, name, watermark, subtitle, description, category, artwork,
                            card_bg, portion_options, unit, base_price, counter_price, calories,
                            dietary_tag, prep_tag, preorder_quota, orderable_in_advance, rating,
                            review_count, waste_saved_pct
                        FROM meal_items
                        WHERE menu_id = %s
                        ORDER BY created_at;
                        """,
                        (new_id, source["id"]),
                    )
                    day_shift = (menu_date - source["menu_date"]).days
                    cur.execute(
                        """
                        INSERT INTO pickup_slots (menu_id, label, window_start, window_end, counter, capacity)
                        SELECT %s, label,
                               window_start + make_interval(days => %s::int),
                               window_end + make_interval(days => %s::int),
                               counter, capacity
                        FROM pickup_slots
                        WHERE menu_id = %s;
                        """,
                        (new_id, day_shift, day_shift, source["id"]),
                    )
                return str(new_id)
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A {meal_type} menu already exists for {menu_date.isoformat()}",
        ) from exc


def list_menus_raw(
    menu_date: date | None = None,
    meal_type: str | None = None,
) -> list[dict]:
    conditions = ["m.status <> 'cancelled'"]
    params: list = []

    if menu_date is not None:
        conditions.append("m.menu_date = %s")
        params.append(menu_date)
    if meal_type is not None:
        conditions.append("m.meal_type = %s")
        params.append(meal_type)

    where_clause = " AND ".join(conditions)
    query = f"""
        SELECT
            m.id,
            m.menu_date,
            m.meal_type,
            m.title,
            m.pre_order_open_at,
            m.pre_order_close_at,
            m.status
        FROM menus m
        WHERE {where_clause}
        ORDER BY m.menu_date ASC,
            CASE m.meal_type
                WHEN 'breakfast' THEN 1
                WHEN 'lunch' THEN 2
                WHEN 'snacks' THEN 3
                WHEN 'dinner' THEN 4
                ELSE 5
            END;
    """

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            menus = cur.fetchall()
            if not menus:
                return []

            menu_ids = [m["id"] for m in menus]
            items_by_menu = _fetch_items_for_menus(cur, menu_ids)
            slots_by_menu = _fetch_slots_for_menus(cur, menu_ids)

            for m in menus:
                m["items"] = items_by_menu.get(m["id"], [])
                m["pickup_slots"] = slots_by_menu.get(m["id"], [])
            return menus


def get_menu_by_id_raw(menu_id: str) -> dict | None:
    query = """
        SELECT
            id,
            menu_date,
            meal_type,
            title,
            pre_order_open_at,
            pre_order_close_at,
            status
        FROM menus
        WHERE id = %s
        LIMIT 1;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, (menu_id,))
            menu = cur.fetchone()
            if not menu:
                return None

            items_by_menu = _fetch_items_for_menus(cur, [menu["id"]])
            slots_by_menu = _fetch_slots_for_menus(cur, [menu["id"]])
            menu["items"] = items_by_menu.get(menu["id"], [])
            menu["pickup_slots"] = slots_by_menu.get(menu["id"], [])
            return menu


def _fetch_items_for_menus(cur, menu_ids: list) -> dict:
    query = """
        SELECT
            mi.id,
            mi.menu_id,
            mi.name,
            mi.watermark,
            mi.subtitle,
            mi.description,
            mi.category,
            mi.artwork,
            mi.card_bg,
            mi.portion_options AS portions,
            mi.unit,
            mi.base_price::float8 AS price,
            mi.counter_price::float8 AS counter_price,
            mi.calories,
            mi.dietary_tag,
            mi.prep_tag,
            GREATEST(
                0,
                mi.preorder_quota - COALESCE((
                    SELECT SUM(b.quantity)
                    FROM bookings b
                    WHERE b.meal_item_id = mi.id
                      AND b.status <> 'cancelled'
                ), 0)
            )::int AS remaining_preorder_quota,
            mi.orderable_in_advance,
            mi.rating::float8 AS rating,
            mi.review_count,
            mi.waste_saved_pct,
            m.meal_type AS meal_period
        FROM meal_items mi
        JOIN menus m ON m.id = mi.menu_id
        WHERE mi.menu_id = ANY(%s)
        ORDER BY mi.created_at ASC, mi.name ASC;
    """
    cur.execute(query, (menu_ids,))
    rows = cur.fetchall()
    grouped: dict = {}
    for r in rows:
        grouped.setdefault(r["menu_id"], []).append(r)
    return grouped


def _fetch_slots_for_menus(cur, menu_ids: list) -> dict:
    query = """
        SELECT
            ps.id,
            ps.menu_id,
            ps.label,
            ps.window_start,
            ps.window_end,
            ps.counter,
            ps.capacity,
            COALESCE((
                SELECT SUM(b.quantity)
                FROM bookings b
                WHERE b.pickup_slot_id = ps.id
                  AND b.status <> 'cancelled'
            ), 0)::int AS booked
        FROM pickup_slots ps
        WHERE ps.menu_id = ANY(%s)
        ORDER BY ps.window_start ASC;
    """
    cur.execute(query, (menu_ids,))
    rows = cur.fetchall()
    grouped: dict = {}
    for r in rows:
        grouped.setdefault(r["menu_id"], []).append(r)
    return grouped
