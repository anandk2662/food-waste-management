from datetime import date

from fastapi import HTTPException, status

from core.tokens import parse_token_input
from repository.kitchen import (
    get_token_by_code,
    list_production,
    list_tokens,
    update_token_status,
    upsert_production,
)
from services.notifications import notify_user


def get_daily_production(menu_date: date | None = None) -> list[dict]:
    return list_production(menu_date or date.today())


def get_daily_demand(menu_date: date | None = None) -> list[dict]:
    rows = list_production(menu_date or date.today())
    return [
        {
            "meal_item_id": r["id"],
            "menu_id": r["menu_id"],
            "menu_date": r["menu_date"],
            "meal_period": r["meal_period"],
            "name": r["name"],
            "unit": r["unit"],
            "preorder_half": r["preorder_half"],
            "preorder_regular": r["preorder_regular"],
            "preorder_large": r["preorder_large"],
            "total_preorders": r["preorder_half"] + r["preorder_regular"] + r["preorder_large"],
        }
        for r in rows
    ]


def record_production(
    *,
    meal_item_id: str,
    planned_qty: int,
    prepared_qty: int,
    actor_id: str,
) -> dict:
    return upsert_production(meal_item_id, planned_qty, prepared_qty, actor_id)


def get_daily_tokens(menu_date: date | None = None) -> list[dict]:
    return list_tokens(menu_date or date.today())


def verify_token_code(raw_code: str) -> dict:
    token = get_token_by_code(parse_token_input(raw_code))
    if not token:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Token not found",
        )
    return token


def transition_token_status(booking_id: str, new_status: str, actor_id: str) -> dict:
    updated = update_token_status(booking_id, new_status, actor_id)
    user_id = updated.get("user_id")
    if new_status == "ready":
        rack = updated.get("rack_slot") or "Unassigned"
        notify_user(
            user_id=user_id,
            notif_type="ready",
            title="Meal Ready for Pickup!",
            message=f"{updated['item_name']} ({updated['token_code']}) is ready at {updated['counter']} • Rack: {rack}.",
        )
    elif new_status == "collected":
        notify_user(
            user_id=user_id,
            notif_type="feedback",
            title="Meal Collected — Share Feedback",
            message=f"Hope you enjoyed {updated['item_name']}! Rate your portion size to help reduce food waste.",
        )
    return updated
