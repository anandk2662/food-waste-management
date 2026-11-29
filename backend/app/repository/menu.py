from datetime import date

from db.connection import get_connection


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
