from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from core.dependencies import KITCHEN_ROLES, get_current_user, require_roles
from schemas.menu import (
    BulkMenuScheduleOut,
    MealItemCreateRequest,
    MealItemOut,
    MealItemUpdateRequest,
    MealPeriod,
    MenuCreateRequest,
    MenuScheduleRequest,
    MenuStatusRequest,
    MenuSummaryOut,
    MenuUpdateRequest,
    PickupSlotCreateRequest,
    PickupSlotOut,
)
from services.menus import (
    add_menu_item,
    add_pickup_slot,
    change_menu_status,
    create_menu,
    edit_menu_item,
    get_menu_detail,
    list_menus,
    remove_menu,
    remove_menu_item,
    remove_pickup_slot,
    schedule_fixed_menus,
    update_menu,
)

router = APIRouter(
    prefix="/api/v1/menus",
    tags=["Menus"],
)


@router.get("", response_model=list[MenuSummaryOut])
def get_menus(
    menu_date: date | None = Query(default=None),
    meal_type: MealPeriod | None = Query(default=None),
    _current_user: dict = Depends(get_current_user),
):
    return list_menus(menu_date=menu_date, meal_type=meal_type)


@router.get("/{menu_id}", response_model=MenuSummaryOut)
def get_menu(
    menu_id: UUID,
    _current_user: dict = Depends(get_current_user),
):
    return get_menu_detail(str(menu_id))


@router.post("", response_model=MenuSummaryOut, status_code=status.HTTP_201_CREATED)
def create_new_menu(
    data: MenuCreateRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return create_menu(data)


@router.post("/bulk-schedule", response_model=BulkMenuScheduleOut, status_code=status.HTTP_201_CREATED)
def create_scheduled_menus(
    data: MenuScheduleRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return schedule_fixed_menus(data)


@router.patch("/{menu_id}", response_model=MenuSummaryOut)
def patch_menu(
    menu_id: UUID,
    data: MenuUpdateRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return update_menu(str(menu_id), data)


@router.patch("/{menu_id}/status", response_model=MenuSummaryOut)
def update_menu_status(
    menu_id: UUID,
    data: MenuStatusRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return change_menu_status(str(menu_id), data.status)


@router.delete("/{menu_id}")
def delete_menu(
    menu_id: UUID,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return remove_menu(str(menu_id))


@router.post("/{menu_id}/items", response_model=MealItemOut, status_code=status.HTTP_201_CREATED)
def create_dish_in_menu(
    menu_id: UUID,
    data: MealItemCreateRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return add_menu_item(str(menu_id), data)


@router.patch("/{menu_id}/items/{item_id}", response_model=MealItemOut)
def update_dish_in_menu(
    menu_id: UUID,
    item_id: UUID,
    data: MealItemUpdateRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return edit_menu_item(str(menu_id), str(item_id), data)


@router.delete("/{menu_id}/items/{item_id}")
def delete_dish_from_menu(
    menu_id: UUID,
    item_id: UUID,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return remove_menu_item(str(menu_id), str(item_id))


@router.post("/{menu_id}/slots", response_model=PickupSlotOut, status_code=status.HTTP_201_CREATED)
def create_slot_in_menu(
    menu_id: UUID,
    data: PickupSlotCreateRequest,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return add_pickup_slot(str(menu_id), data)


@router.delete("/{menu_id}/slots/{slot_id}")
def delete_slot_from_menu(
    menu_id: UUID,
    slot_id: UUID,
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return remove_pickup_slot(str(menu_id), str(slot_id))
