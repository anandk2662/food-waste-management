from datetime import date, datetime, time, timedelta, timezone

from fastapi import HTTPException, status

from repository.menu import (
    cancel_or_remove_menu,
    create_meal_item,
    create_menu_from_template,
    create_pickup_slot,
    delete_meal_item,
    delete_pickup_slot,
    get_menu_by_id_raw,
    list_menus_raw,
    set_menu_status,
    update_meal_item,
    update_menu_fields,
)
from schemas.menu import (
    MealItemCreateRequest,
    MealItemUpdateRequest,
    MenuCreateRequest,
    MenuUpdateRequest,
    PickupSlotCreateRequest,
    WindowStatus,
)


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


def _parse_clock(value: str) -> time:
    cleaned = value.strip().upper()
    for fmt in ("%I:%M %p", "%I:%M%p", "%H:%M"):
        try:
            return datetime.strptime(cleaned, fmt).time()
        except ValueError:
            continue
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Invalid time '{value}'. Use e.g. 08:00 AM or 20:30.",
    )


def create_menu(data: MenuCreateRequest) -> dict:
    """Pre-orders open today at open_time and close on the menu date at close_time
    (server local time)."""
    local_tz = datetime.now().astimezone().tzinfo
    today = date.today()
    menu_date = data.menu_date or today + timedelta(days=1)
    if menu_date < today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Menu date cannot be in the past",
        )

    open_at = datetime.combine(today, _parse_clock(data.open_time), tzinfo=local_tz)
    close_at = datetime.combine(menu_date, _parse_clock(data.close_time), tzinfo=local_tz)
    if close_at <= open_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pre-order close time must be after the open time",
        )

    menu_id = create_menu_from_template(
        menu_date=menu_date,
        meal_type=data.meal_type,
        title=data.title,
        open_at=open_at,
        close_at=close_at,
        image_url=data.image_url,
        copy_from_latest=data.copy_from_latest,
    )
    return get_menu_detail(menu_id)


def change_menu_status(menu_id: str, new_status: str) -> dict:
    if not set_menu_status(menu_id, new_status):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    return get_menu_detail(menu_id)


def update_menu(menu_id: str, data: MenuUpdateRequest) -> dict:
    existing = get_menu_by_id_raw(menu_id)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )

    local_tz = datetime.now().astimezone().tzinfo
    target_date = data.menu_date or existing["menu_date"]
    open_at = existing["pre_order_open_at"]
    close_at = existing["pre_order_close_at"]

    if data.open_time is not None:
        open_date = min(open_at.date(), target_date)
        open_at = datetime.combine(open_date, _parse_clock(data.open_time), tzinfo=local_tz)
    if data.close_time is not None or data.menu_date is not None:
        close_clock = _parse_clock(data.close_time) if data.close_time is not None else close_at.astimezone(local_tz).time()
        close_at = datetime.combine(target_date, close_clock, tzinfo=local_tz)

    if close_at <= open_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pre-order close time must be after the open time",
        )

    update_menu_fields(
        menu_id,
        title=data.title,
        meal_type=data.meal_type,
        menu_date=data.menu_date,
        open_at=open_at if data.open_time is not None else None,
        close_at=close_at if (data.close_time is not None or data.menu_date is not None) else None,
        image_url=data.image_url,
        status_val=data.status,
    )
    return get_menu_detail(menu_id)


def remove_menu(menu_id: str) -> dict:
    if not cancel_or_remove_menu(menu_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    return {"message": "Menu cancelled"}


def add_menu_item(menu_id: str, data: MealItemCreateRequest) -> dict:
    return create_meal_item(menu_id, data.model_dump())


def edit_menu_item(menu_id: str, item_id: str, data: MealItemUpdateRequest) -> dict:
    updates = data.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No dish fields provided to update",
        )
    updated = update_meal_item(menu_id, item_id, updates)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dish not found in this menu",
        )
    return updated


def remove_menu_item(menu_id: str, item_id: str) -> dict:
    if not delete_meal_item(menu_id, item_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dish not found in this menu",
        )
    return {"message": "Dish removed from menu"}


def add_pickup_slot(menu_id: str, data: PickupSlotCreateRequest) -> dict:
    menu = get_menu_by_id_raw(menu_id)
    if not menu:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    local_tz = datetime.now().astimezone().tzinfo
    start_t = _parse_clock(data.start_time)
    end_t = _parse_clock(data.end_time)
    w_start = datetime.combine(menu["menu_date"], start_t, tzinfo=local_tz)
    w_end = datetime.combine(menu["menu_date"], end_t, tzinfo=local_tz)
    if w_end <= w_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Slot end time must be after start time",
        )
    label = (
        data.label.strip()
        if data.label and data.label.strip()
        else f"{w_start.strftime('%I:%M').lstrip('0')} – {w_end.strftime('%I:%M %p').lstrip('0')}"
    )
    return create_pickup_slot(
        menu_id=menu_id,
        label=label,
        window_start=w_start,
        window_end=w_end,
        counter=data.counter,
        capacity=data.capacity,
    )


def remove_pickup_slot(menu_id: str, slot_id: str) -> dict:
    if not delete_pickup_slot(menu_id, slot_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pickup slot not found in this menu",
        )
    return {"message": "Pickup slot deleted"}


def get_menu_detail(menu_id: str) -> dict:
    menu = get_menu_by_id_raw(menu_id)
    if not menu:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    return _hydrate_menu(menu, datetime.now(timezone.utc))
