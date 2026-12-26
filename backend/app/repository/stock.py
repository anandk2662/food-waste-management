"""Per-dish stock reconciliation shared by production, counter orders, waste and redistribution.

remaining = prepared - collected pre-orders - counter sales - wasted - redistributed
"""

from fastapi import HTTPException, status

STOCK_SELECT = """
    SELECT
        mi.id,
        mi.menu_id,
        m.menu_date,
        m.meal_type AS meal_period,
        mi.name,
        mi.unit,
        ROUND((mi.counter_price * (100 - COALESCE(mi.surplus_discount_pct, 0)) / 100.0)::numeric, 2)::float8 AS price,
        mi.card_bg,
        mi.is_available,
        COALESCE(mi.surplus_discount_pct, 0)::int AS surplus_discount_pct,
        COALESCE(bk.half, 0)::int AS preorder_half,
        COALESCE(bk.regular, 0)::int AS preorder_regular,
        COALESCE(bk.large, 0)::int AS preorder_large,
        COALESCE(pr.planned_qty, 0) AS planned_qty,
        COALESCE(pr.prepared_qty, 0) AS actual_prepared_qty,
        COALESCE(bk.collected, 0)::int AS served_preorder,
        COALESCE(co.qty, 0)::int AS served_counter,
        COALESCE(w.qty, 0)::int AS wasted_qty,
        COALESCE(r.qty, 0)::int AS redistributed_qty
    FROM meal_items mi
    JOIN menus m ON m.id = mi.menu_id
    LEFT JOIN production_records pr ON pr.meal_item_id = mi.id
    LEFT JOIN LATERAL (
        SELECT
            SUM(quantity) FILTER (WHERE status <> 'cancelled' AND portion = 'Half') AS half,
            SUM(quantity) FILTER (WHERE status <> 'cancelled' AND portion = 'Regular') AS regular,
            SUM(quantity) FILTER (WHERE status <> 'cancelled' AND portion = 'Large') AS large,
            SUM(quantity) FILTER (WHERE status = 'collected') AS collected
        FROM bookings
        WHERE meal_item_id = mi.id
    ) bk ON TRUE
    LEFT JOIN LATERAL (
        SELECT SUM(quantity) AS qty FROM counter_order_items WHERE meal_item_id = mi.id
    ) co ON TRUE
    LEFT JOIN LATERAL (
        SELECT SUM(quantity) AS qty FROM waste_records WHERE meal_item_id = mi.id
    ) w ON TRUE
    LEFT JOIN LATERAL (
        SELECT SUM(quantity) AS qty FROM redistribution_records WHERE meal_item_id = mi.id
    ) r ON TRUE
"""


def consumed_qty(row: dict) -> int:
    return (
        row["served_preorder"]
        + row["served_counter"]
        + row["wasted_qty"]
        + row["redistributed_qty"]
    )


def with_remaining(row: dict) -> dict:
    return {
        **row,
        "remaining_qty": max(0, row["actual_prepared_qty"] - consumed_qty(row)),
    }


def lock_item_stock(cur, meal_item_id: str) -> dict:
    """Lock the dish row (serialises stock writes) and return its stock with remaining_qty."""
    cur.execute("SELECT id FROM meal_items WHERE id = %s FOR UPDATE;", (meal_item_id,))
    if not cur.fetchone():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal item not found")
    cur.execute(f"{STOCK_SELECT} WHERE mi.id = %s;", (meal_item_id,))
    stock_row = cur.fetchone()
    if not stock_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal item not found")
    return with_remaining(stock_row)
