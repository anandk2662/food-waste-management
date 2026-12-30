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


def get_revenue_report_raw(*, start_date=None, end_date=None) -> dict:
    """Owner/admin financial breakdown in integer paise with optional date filters."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            booking_clauses = ["b.status <> 'cancelled'"]
            counter_clauses = ["co.payment_status = 'paid'"]
            b_params: list = []
            c_params: list = []

            if start_date is not None:
                booking_clauses.append("b.created_at::date >= %s")
                counter_clauses.append("co.created_at::date >= %s")
                b_params.append(start_date)
                c_params.append(start_date)
            if end_date is not None:
                booking_clauses.append("b.created_at::date <= %s")
                counter_clauses.append("co.created_at::date <= %s")
                b_params.append(end_date)
                c_params.append(end_date)

            b_where = " AND ".join(booking_clauses)
            c_where = " AND ".join(counter_clauses)

            cur.execute(
                f"""
                SELECT
                    COUNT(*) FILTER (WHERE b.payment_status = 'paid')::int AS paid_online_orders,
                    COALESCE(SUM(
                        COALESCE(NULLIF(b.total_amount_paise, 0), ROUND(b.total_price * 100)::int)
                    ) FILTER (WHERE b.payment_status IN ('paid', 'refund_pending')), 0)::int AS online_paise,
                    COALESCE(SUM(b.discount_paise), 0)::int AS discounts_paise,
                    COUNT(*) FILTER (WHERE b.payment_status = 'failed')::int AS payment_failures,
                    COALESCE(SUM(
                        COALESCE(NULLIF(b.total_amount_paise, 0), ROUND(b.total_price * 100)::int)
                    ) FILTER (WHERE b.payment_status = 'refunded'), 0)::int AS refunded_paise
                FROM bookings b
                WHERE {b_where};
                """,
                b_params,
            )
            online = cur.fetchone() or {}

            cur.execute(
                f"""
                SELECT
                    COUNT(*)::int AS walkin_orders,
                    COALESCE(SUM(
                        COALESCE(NULLIF(co.total_amount_paise, 0), ROUND(co.total_amount * 100)::int)
                    ) FILTER (WHERE COALESCE(co.payment_method, 'CASH') = 'CASH'), 0)::int AS cash_paise,
                    COALESCE(SUM(
                        COALESCE(NULLIF(co.total_amount_paise, 0), ROUND(co.total_amount * 100)::int)
                    ) FILTER (WHERE co.payment_method = 'COUNTER_UPI'), 0)::int AS counter_upi_paise
                FROM counter_orders co
                WHERE {c_where};
                """,
                c_params,
            )
            walkin = cur.fetchone() or {}

            cur.execute(
                f"""
                SELECT mi.name AS item_name,
                       SUM(b.quantity)::int AS units_sold
                FROM bookings b
                JOIN meal_items mi ON mi.id = b.meal_item_id
                WHERE {b_where} AND b.status = 'collected'
                GROUP BY mi.name
                ORDER BY units_sold DESC
                LIMIT 8;
                """,
                b_params,
            )
            best_sellers = cur.fetchall()

            cur.execute(
                f"""
                SELECT EXTRACT(HOUR FROM b.created_at)::int AS hour,
                       COUNT(*)::int AS orders
                FROM bookings b
                WHERE {b_where}
                GROUP BY hour
                ORDER BY orders DESC, hour ASC
                LIMIT 6;
                """,
                b_params,
            )
            peak_hours = cur.fetchall()

    online_paise = int(online.get("online_paise", 0))
    cash_paise = int(walkin.get("cash_paise", 0))
    counter_upi_paise = int(walkin.get("counter_upi_paise", 0))
    return {
        "start_date": start_date.isoformat() if start_date else None,
        "end_date": end_date.isoformat() if end_date else None,
        "total_revenue_paise": online_paise + cash_paise + counter_upi_paise,
        "online_paise": online_paise,
        "cash_paise": cash_paise,
        "counter_upi_paise": counter_upi_paise,
        "paid_online_orders": int(online.get("paid_online_orders", 0)),
        "walkin_orders": int(walkin.get("walkin_orders", 0)),
        "payment_failures": int(online.get("payment_failures", 0)),
        "refunded_paise": int(online.get("refunded_paise", 0)),
        "discounts_paise": int(online.get("discounts_paise", 0)),
        "best_sellers": best_sellers,
        "peak_hours": peak_hours,
    }
