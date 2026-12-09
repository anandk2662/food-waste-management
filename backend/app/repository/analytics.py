from db.connection import get_connection
from repository.operations import waste_trend


def get_summary_raw() -> dict:
    query = """
        SELECT
            (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
            (SELECT COUNT(*)::int FROM bookings WHERE status = 'collected') AS collected_bookings,
            (SELECT COUNT(*)::int FROM bookings WHERE status = 'cancelled') AS cancelled_bookings,
            (SELECT COUNT(*)::int FROM attendance WHERE outcome = 'no-show') AS no_show_bookings,
            (SELECT COUNT(*)::int FROM bookings b
             LEFT JOIN attendance a ON a.booking_id = b.id
             WHERE b.status IN ('ordered', 'preparing', 'ready')
               AND COALESCE(a.outcome, '') <> 'no-show') AS active_bookings,
            COALESCE((SELECT SUM(planned_qty) FROM production_records), 0)::int AS total_planned,
            COALESCE((SELECT SUM(prepared_qty) FROM production_records), 0)::int AS total_prepared,
            COALESCE((SELECT SUM(quantity) FROM bookings WHERE status = 'collected'), 0)::int AS total_served_preorder,
            COALESCE((SELECT SUM(quantity) FROM counter_order_items), 0)::int AS total_served_counter,
            COALESCE((SELECT SUM(quantity) FROM waste_records), 0)::int AS total_wasted,
            COALESCE((SELECT SUM(quantity) FROM redistribution_records), 0)::int AS total_redistributed;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query)
            return cur.fetchone() or {}


def get_waste_breakdown_raw(days: int = 7) -> dict:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT reason, COALESCE(SUM(quantity), 0)::int AS quantity
                FROM waste_records
                GROUP BY reason
                ORDER BY quantity DESC;
                """
            )
            by_reason = cur.fetchall()

            cur.execute(
                """
                SELECT m.meal_type AS meal_period, COALESCE(SUM(w.quantity), 0)::int AS quantity
                FROM waste_records w
                JOIN meal_items mi ON mi.id = w.meal_item_id
                JOIN menus m ON m.id = mi.menu_id
                GROUP BY m.meal_type
                ORDER BY quantity DESC;
                """
            )
            by_meal = cur.fetchall()

            cur.execute(
                """
                SELECT mi.name AS item_name, COALESCE(SUM(w.quantity), 0)::int AS quantity, mi.unit
                FROM waste_records w
                JOIN meal_items mi ON mi.id = w.meal_item_id
                GROUP BY mi.name, mi.unit
                ORDER BY quantity DESC
                LIMIT 10;
                """
            )
            by_item = cur.fetchall()

    trend = waste_trend(days)
    total_wasted = sum(r["quantity"] for r in by_reason)
    return {
        "total_wasted": total_wasted,
        "by_reason": by_reason,
        "by_meal": by_meal,
        "by_item": by_item,
        "trend": trend,
    }


def get_demand_metrics_raw() -> dict:
    query = """
        SELECT
            COALESCE((SELECT SUM(quantity) FROM bookings WHERE status <> 'cancelled'), 0)::int AS preorder_units,
            COALESCE((SELECT SUM(quantity) FROM counter_order_items), 0)::int AS counter_units,
            (SELECT COUNT(*)::int FROM bookings WHERE status <> 'cancelled') AS total_bookings,
            (SELECT COUNT(*)::int FROM attendance WHERE outcome = 'no-show') AS no_show_count;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query)
            return cur.fetchone() or {}


def get_operations_metrics_raw() -> dict:
    query = """
        SELECT
            COALESCE((SELECT SUM(quantity) FROM bookings WHERE status <> 'cancelled'), 0)::int AS preordered_units,
            COALESCE((SELECT SUM(quantity) FROM bookings WHERE status = 'collected'), 0)::int AS collected_units,
            COALESCE((SELECT SUM(prepared_qty) FROM production_records), 0)::int AS prepared_units,
            (
                COALESCE((SELECT SUM(quantity) FROM bookings WHERE status = 'collected'), 0) +
                COALESCE((SELECT SUM(quantity) FROM counter_order_items), 0)
            )::int AS served_units,
            COALESCE((SELECT SUM(quantity) FROM waste_records), 0)::int AS wasted_units,
            COALESCE((SELECT SUM(quantity) FROM redistribution_records), 0)::int AS redistributed_units;
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query)
            return cur.fetchone() or {}
