from datetime import date, datetime, timezone

from fastapi import HTTPException, status

from repository.menu import get_menu_by_id_raw, list_menus_raw
from schemas.menu import WindowStatus


def _compute_window_status(menu: dict, now: datetime) -> tuple[WindowStatus, str]:
    open_at: datetime = menu["pre_order_open_at"]
    close_at: datetime = menu["pre_order_close_at"]
    raw_status: str = menu["status"]

    if raw_status != "open" or now >= close_at:
        return "closed", "Pre-order window closed"

    if now < open_at:
        return "closed", f"Opens at {open_at.strftime('%I:%M %p').lstrip('0')}"

    remaining_seconds = int((close_at - now).total_seconds())
    remaining_mins = max(1, remaining_seconds // 60)

    if remaining_mins <= 45:
        return "closing_soon", f"{remaining_mins} mins left to pre-order"

    return "open", f"Open until {close_at.strftime('%I:%M %p').lstrip('0')}"


def _hydrate_menu(menu: dict, now: datetime) -> dict:
    window_status, cutoff_remaining = _compute_window_status(menu, now)
    items = []
    for item in menu["items"]:
        remaining = 0 if window_status == "closed" else item["remaining_preorder_quota"]
        items.append(
            {
                **item,
                "remaining_preorder_quota": remaining,
            }
        )

    return {
        **menu,
        "window_status": window_status,
        "cutoff_remaining": cutoff_remaining,
        "items": items,
    }


def list_menus(
    menu_date: date | None = None,
    meal_type: str | None = None,
) -> list[dict]:
    now = datetime.now(timezone.utc)
    menus = list_menus_raw(menu_date=menu_date, meal_type=meal_type)
    return [_hydrate_menu(m, now) for m in menus]


def get_menu_detail(menu_id: str) -> dict:
    menu = get_menu_by_id_raw(menu_id)
    if not menu:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    return _hydrate_menu(menu, datetime.now(timezone.utc))
