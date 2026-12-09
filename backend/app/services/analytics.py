from repository.analytics import (
    get_demand_metrics_raw,
    get_operations_metrics_raw,
    get_summary_raw,
    get_waste_breakdown_raw,
)


def _pct(part: int, whole: int) -> float:
    return round((part / whole) * 100, 1) if whole > 0 else 0.0


def get_analytics_summary() -> dict:
    return get_summary_raw()


def get_analytics_waste(days: int = 7) -> dict:
    return get_waste_breakdown_raw(days)


def get_analytics_demand() -> dict:
    row = get_demand_metrics_raw()
    total_demand = row["preorder_units"] + row["counter_units"]
    return {
        **row,
        "total_demand_units": total_demand,
        "preorder_share_pct": _pct(row["preorder_units"], total_demand),
        "counter_share_pct": _pct(row["counter_units"], total_demand),
        "no_show_rate_pct": _pct(row["no_show_count"], row["total_bookings"]),
    }


def get_analytics_operations() -> dict:
    row = get_operations_metrics_raw()
    return {
        **row,
        "collection_rate_pct": _pct(row["collected_units"], row["preordered_units"]),
        "prepared_vs_served_pct": _pct(row["served_units"], row["prepared_units"]),
        "served_vs_wasted_pct": _pct(
            row["wasted_units"], row["served_units"] + row["wasted_units"]
        ),
    }
