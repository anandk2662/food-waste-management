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
    menu_exists_for_date,
    set_menu_status,
    update_meal_item,
    update_menu_fields,
)
from schemas.menu import (
    MealItemCreateRequest,
    MealItemUpdateRequest,
    MenuCreateRequest,
    MenuScheduleRequest,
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
        is_avail = bool(item.get("is_available", True))
        remaining = (
            0
            if (window_status == "closed" or not is_avail)
            else item["remaining_preorder_quota"]
        )
        items.append(
            {
                **item,
                "is_available": is_avail,
                "surplus_discount_pct": int(item.get("surplus_discount_pct", 0) or 0),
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


def schedule_fixed_menus(data: MenuScheduleRequest) -> dict:
    """Bulk-create recurring weekly, monthly, or custom-span menus on selected weekdays."""
    local_tz = datetime.now().astimezone().tzinfo
    today = date.today()
    start = data.start_date or today
    if start < today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Schedule start date cannot be in the past",
        )

    total_days = 7 if data.schedule_mode == "week" else (30 if data.schedule_mode == "month" else data.days_count)
    allowed_weekdays = {d for d in data.weekdays if 0 <= d <= 6}
    if not allowed_weekdays:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Select at least one weekday",
        )

    open_clock = _parse_clock(data.open_time)
    close_clock = _parse_clock(data.close_time)
    if close_clock <= open_clock:
        # Still permit opening day-before for future dates, or same-day close > open
        pass

    created_menus: list[dict] = []
    skipped_dates: list[date] = []
    source_id = str(data.source_menu_id) if data.source_menu_id else None

    for offset in range(total_days):
        target_date = start + timedelta(days=offset)
        if target_date.weekday() not in allowed_weekdays:
            continue

        if data.skip_existing and menu_exists_for_date(target_date, data.meal_type):
            skipped_dates.append(target_date)
            continue

        open_date = today if target_date <= today + timedelta(days=1) else (target_date - timedelta(days=1))
        open_at = datetime.combine(open_date, open_clock, tzinfo=local_tz)
        close_at = datetime.combine(target_date, close_clock, tzinfo=local_tz)
        if close_at <= open_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Pre-order close time must be after the open time",
            )

        new_id = create_menu_from_template(
            menu_date=target_date,
            meal_type=data.meal_type,
            title=data.title,
            open_at=open_at,
            close_at=close_at,
            image_url=data.image_url,
            copy_from_latest=data.copy_from_latest,
            source_menu_id=source_id,
        )
        # Chain subsequent dates to the first created/source menu so dishes stay consistent
        if not source_id:
            source_id = new_id
        created_menus.append(get_menu_detail(new_id))

    if not created_menus and not skipped_dates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No calendar dates matched your selected weekday filter",
        )

    return {
        "created_count": len(created_menus),
        "skipped_dates": skipped_dates,
        "menus": created_menus,
    }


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
