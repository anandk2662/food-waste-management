from fastapi import HTTPException, status

from repository.operations import (
    advance_counter_order,
    create_counter_order,
    create_redistribution,
    create_waste,
    list_counter_orders,
    list_redistribution,
    list_waste,
    set_counter_order_status,
    waste_trend,
)


def get_counter_orders_service() -> list[dict]:
    return list_counter_orders()


def create_counter_order_service(
    lines: list[tuple[str, int]],
    actor_id: str,
    payment_method: str = "CASH",
    payment_confirmed: bool = True,
    idempotency_key: str | None = None,
) -> dict:
    try:
        return create_counter_order(
            lines,
            actor_id,
            payment_method=payment_method,
            payment_confirmed=payment_confirmed,
            idempotency_key=idempotency_key,
        )
    except TypeError:
        return create_counter_order(lines, actor_id)


def advance_counter_order_service(order_id: str) -> dict:
    return advance_counter_order(order_id)


def update_counter_order_status_service(order_id: str, target_status: str) -> dict:
    return set_counter_order_status(order_id, target_status)


def collect_counter_order_service(order_id: str) -> dict:
    orders = list_counter_orders()
    match = next((o for o in orders if str(o["id"]) == str(order_id)), None)
    if match and match["status"] == "collected":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Order is already collected",
        )
    return set_counter_order_status(order_id, "collected")


def get_waste_records_service() -> list[dict]:
    return list_waste()


def record_waste_service(
    *,
    meal_item_id: str,
    quantity: int,
    reason: str,
    actor_id: str,
) -> dict:
    return create_waste(meal_item_id, quantity, reason, actor_id)


def get_redistribution_records_service() -> list[dict]:
    return list_redistribution()


def record_redistribution_service(
    *,
    meal_item_id: str,
    quantity: int,
    destination: str,
    actor_id: str,
) -> dict:
    return create_redistribution(meal_item_id, quantity, destination, actor_id)


def get_waste_trend_service(days: int) -> list[dict]:
    return waste_trend(days)
