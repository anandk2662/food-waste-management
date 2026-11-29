from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from core.dependencies import get_current_user
from schemas.menu import MealPeriod, MenuSummaryOut
from services.menus import get_menu_detail, list_menus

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
