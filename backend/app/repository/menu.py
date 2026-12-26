from datetime import date, datetime, time, timedelta

from fastapi import HTTPException, status
import psycopg.errors

from db.connection import get_connection, get_transaction

DEFAULT_SLOT_STARTS: dict[str, tuple[int, int]] = {
    "breakfast": (8, 0),
    "lunch": (12, 15),
    "snacks": (16, 0),
    "dinner": (19, 30),
}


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
    meal_type: str | None = None,
    menu_date: date | None = None,
    open_at: datetime | None = None,
    close_at: datetime | None = None,
    image_url: str | None = None,
    status_val: str | None = None,
) -> bool:
    sets: list[str] = ["updated_at = NOW()"]
    params: list = []
    if title is not None:
        sets.append("title = %s")
        params.append(title.strip())
    if meal_type is not None:
        sets.append("meal_type = %s")
        params.append(meal_type)
    if menu_date is not None:
        sets.append("menu_date = %s")
        params.append(menu_date)
    if open_at is not None:
        sets.append("pre_order_open_at = %s")
        params.append(open_at)
    if close_at is not None:
        sets.append("pre_order_close_at = %s")
        params.append(close_at)
    if image_url is not None:
        sets.append("image_url = %s")
        params.append(image_url.strip())
    if status_val is not None:
        sets.append("status = %s")
        params.append(status_val)
    params.append(menu_id)

    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"UPDATE menus SET {', '.join(sets)} WHERE id = %s RETURNING id;",
                    params,
                )
                return cur.fetchone() is not None
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A menu for that date and meal period already exists",
        ) from exc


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
            row = cur.fetchone()
            if row and row["active_count"] > 0:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Cannot remove a menu with active pre-orders",
                )
            cur.execute(
                "UPDATE menus SET status = 'cancelled', updated_at = NOW() WHERE id = %s;",
                (menu_id,),
            )
            return True


def _insert_default_slots(
    cur,
    *,
    menu_id: str,
    menu_date: date,
    meal_type: str,
    tzinfo,
) -> None:
    hour, minute = DEFAULT_SLOT_STARTS.get(meal_type, (12, 15))
    slot_base = datetime.combine(menu_date, time(hour, minute), tzinfo=tzinfo)
    for idx, counter in enumerate(("Counter A", "Counter B")):
        w_start = slot_base + timedelta(minutes=idx * 15)
        w_end = w_start + timedelta(minutes=15)
        label = (
            f"{w_start.strftime('%I:%M').lstrip('0')} – "
            f"{w_end.strftime('%I:%M %p').lstrip('0')}"
        )
        cur.execute(
            """
            INSERT INTO pickup_slots (menu_id, label, window_start, window_end, counter, capacity)
            VALUES (%s, %s, %s, %s, %s, 60);
            """,
            (menu_id, label, w_start, w_end, counter),
        )


def menu_exists_for_date(menu_date: date, meal_type: str) -> bool:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM menus WHERE menu_date = %s AND meal_type = %s LIMIT 1;",
                (menu_date, meal_type),
            )
            return cur.fetchone() is not None


def create_menu_from_template(
    *,
    menu_date: date,
    meal_type: str,
    title: str,
    open_at: datetime,
    close_at: datetime,
    image_url: str = "",
    copy_from_latest: bool = True,
    source_menu_id: str | None = None,
) -> str:
    """Create a menu, optionally copying dishes & pickup slots from a specified template
    menu or the latest earlier menu of the same meal type."""
    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO menus (menu_date, meal_type, title, image_url, pre_order_open_at, pre_order_close_at, status)
                    VALUES (%s, %s, %s, %s, %s, %s, 'open')
                    RETURNING id;
                    """,
                    (menu_date, meal_type, title.strip(), image_url.strip(), open_at, close_at),
                )
                row = cur.fetchone()
                assert row is not None
                new_id = row["id"]

                copied_slots = False
                if source_menu_id:
                    cur.execute(
                        """
                        SELECT m.id, m.menu_date
                        FROM menus m
                        WHERE m.id = %s AND m.id <> %s AND m.status <> 'cancelled'
                        LIMIT 1;
                        """,
                        (source_menu_id, new_id),
                    )
                    source = cur.fetchone()
                elif copy_from_latest:
                    cur.execute(
                        """
                        SELECT m.id, m.menu_date
                        FROM menus m
                        WHERE m.meal_type = %s AND m.id <> %s AND m.status <> 'cancelled'
                          AND EXISTS (SELECT 1 FROM meal_items mi WHERE mi.menu_id = m.id)
                        ORDER BY m.menu_date DESC
                        LIMIT 1;
                        """,
                        (meal_type, new_id),
                    )
                    source = cur.fetchone()
                else:
                    source = None

                if source:
                    cur.execute(
                        """
                        INSERT INTO meal_items (
                            menu_id, name, watermark, subtitle, description, category, artwork,
                            image_url, card_bg, portion_options, unit, base_price, counter_price, calories,
                            dietary_tag, prep_tag, preorder_quota, orderable_in_advance,
                            is_available, surplus_discount_pct, rating, review_count, waste_saved_pct
                        )
                        SELECT
                            %s, name, watermark, subtitle, description, category, artwork,
                            image_url, card_bg, portion_options, unit, base_price, counter_price, calories,
                            dietary_tag, prep_tag, preorder_quota, orderable_in_advance,
                            is_available, 0, rating, review_count, waste_saved_pct
                        FROM meal_items
                        WHERE menu_id = %s
                        ORDER BY created_at;
                        """,
                        (new_id, source["id"]),
                    )
                    cur.execute(
                        """
                        INSERT INTO production_records (meal_item_id, planned_qty, prepared_qty)
                        SELECT id, preorder_quota + 10, preorder_quota + 10
                        FROM meal_items
                        WHERE menu_id = %s
                        ON CONFLICT (meal_item_id) DO NOTHING;
                        """,
                        (new_id,),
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
                    cur.execute(
                        "SELECT COUNT(*)::int AS slot_count FROM pickup_slots WHERE menu_id = %s;",
                        (new_id,),
                    )
                    slot_count_row = cur.fetchone()
                    copied_slots = bool(slot_count_row and slot_count_row["slot_count"] > 0)

                if not copied_slots:
                    _insert_default_slots(
                        cur,
                        menu_id=str(new_id),
                        menu_date=menu_date,
                        meal_type=meal_type,
                        tzinfo=open_at.tzinfo,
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
            m.image_url,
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
            image_url,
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
            mi.image_url,
            mi.card_bg,
            mi.portion_options AS portions,
            mi.unit,
            mi.base_price::float8 AS price,
            mi.counter_price::float8 AS counter_price,
            mi.calories,
            mi.dietary_tag,
            mi.prep_tag,
            mi.preorder_quota,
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
            mi.is_available,
            mi.surplus_discount_pct,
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


def _get_item_by_id(cur, menu_id: str, item_id: str) -> dict | None:
    grouped = _fetch_items_for_menus(cur, [menu_id])
    for row in grouped.get(menu_id, []):
        if str(row["id"]) == str(item_id):
            return row
    # Keys in grouped are UUID objects when queried via psycopg dict_row.
    for rows in grouped.values():
        for row in rows:
            if str(row["id"]) == str(item_id):
                return row
    return None


def create_meal_item(menu_id: str, data: dict) -> dict:
    watermark = (data.get("watermark") or data["name"].split()[0])[:40]
    counter_price = data.get("counter_price") or round(float(data["price"]) + 15.0, 2)
    quota = int(data.get("preorder_quota", 50))
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id FROM menus WHERE id = %s AND status <> 'cancelled';",
                (menu_id,),
            )
            if not cur.fetchone():
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Menu not found",
                )
            cur.execute(
                """
                INSERT INTO meal_items (
                    menu_id, name, watermark, subtitle, description, category,
                    artwork, image_url, card_bg, portion_options, unit, base_price,
                    counter_price, calories, dietary_tag, prep_tag,
                    preorder_quota, orderable_in_advance, is_available,
                    surplus_discount_pct, waste_saved_pct
                )
                VALUES (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s,
                    %s, %s, %s, %s, %s
                )
                RETURNING id;
                """,
                (
                    menu_id,
                    data["name"].strip(),
                    watermark,
                    data.get("subtitle", "").strip(),
                    data.get("description", "").strip(),
                    data.get("category", "Mains").strip(),
                    data.get("artwork", "thali"),
                    data.get("image_url", "").strip(),
                    data.get("card_bg", "#C9D89D"),
                    list(data.get("portions") or ["Half", "Regular", "Large"]),
                    data.get("unit", "plate").strip(),
                    data["price"],
                    counter_price,
                    data.get("calories", 420),
                    data.get("dietary_tag", "Veg").strip(),
                    data.get("prep_tag", "Smart Pick").strip(),
                    quota,
                    data.get("orderable_in_advance", True),
                    data.get("is_available", True),
                    data.get("surplus_discount_pct", 0),
                    data.get("waste_saved_pct", 92),
                ),
            )
            row = cur.fetchone()
            assert row is not None
            new_item_id = str(row["id"])
            cur.execute(
                """
                INSERT INTO production_records (meal_item_id, planned_qty, prepared_qty)
                VALUES (%s, %s, %s)
                ON CONFLICT (meal_item_id) DO NOTHING;
                """,
                (new_item_id, quota + 10, quota + 10),
            )
            created = _get_item_by_id(cur, menu_id, new_item_id)
            return created or {}


def update_meal_item(menu_id: str, item_id: str, updates: dict) -> dict | None:
    field_map = {
        "name": "name",
        "watermark": "watermark",
        "subtitle": "subtitle",
        "description": "description",
        "category": "category",
        "artwork": "artwork",
        "image_url": "image_url",
        "card_bg": "card_bg",
        "portions": "portion_options",
        "unit": "unit",
        "price": "base_price",
        "counter_price": "counter_price",
        "calories": "calories",
        "dietary_tag": "dietary_tag",
        "prep_tag": "prep_tag",
        "preorder_quota": "preorder_quota",
        "orderable_in_advance": "orderable_in_advance",
        "is_available": "is_available",
        "surplus_discount_pct": "surplus_discount_pct",
        "waste_saved_pct": "waste_saved_pct",
    }
    sets = ["updated_at = NOW()"]
    params: list = []
    for key, column in field_map.items():
        if key in updates and updates[key] is not None:
            val = updates[key]
            if isinstance(val, str):
                val = val.strip()
            sets.append(f"{column} = %s")
            params.append(val)

    params.extend([item_id, menu_id])
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"UPDATE meal_items SET {', '.join(sets)} WHERE id = %s AND menu_id = %s RETURNING id;",
                params,
            )
            if not cur.fetchone():
                return None
            return _get_item_by_id(cur, menu_id, item_id)


def delete_meal_item(menu_id: str, item_id: str) -> bool:
    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT id FROM meal_items WHERE id = %s AND menu_id = %s FOR UPDATE;",
                    (item_id, menu_id),
                )
                if not cur.fetchone():
                    return False
                cur.execute("DELETE FROM production_records WHERE meal_item_id = %s;", (item_id,))
                cur.execute("DELETE FROM meal_items WHERE id = %s AND menu_id = %s;", (item_id, menu_id))
                return True
    except psycopg.errors.ForeignKeyViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete dish with existing orders or stock logs; disable advance pre-order instead",
        ) from exc


def create_pickup_slot(
    *,
    menu_id: str,
    label: str,
    window_start: datetime,
    window_end: datetime,
    counter: str,
    capacity: int,
) -> dict:
    with get_transaction() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id FROM menus WHERE id = %s AND status <> 'cancelled';",
                (menu_id,),
            )
            if not cur.fetchone():
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Menu not found",
                )
            cur.execute(
                """
                INSERT INTO pickup_slots (menu_id, label, window_start, window_end, counter, capacity)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id, menu_id, label, window_start, window_end, counter, capacity, 0::int AS booked;
                """,
                (menu_id, label.strip(), window_start, window_end, counter.strip(), capacity),
            )
            return cur.fetchone() or {}


def delete_pickup_slot(menu_id: str, slot_id: str) -> bool:
    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM pickup_slots WHERE id = %s AND menu_id = %s RETURNING id;",
                    (slot_id, menu_id),
                )
                return cur.fetchone() is not None
    except psycopg.errors.ForeignKeyViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete pickup slot that already has bookings",
        ) from exc
