from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from core.dependencies import KITCHEN_ROLES, STAFF_ROLES, require_roles
from schemas.kitchen import (
    DemandItemOut,
    KitchenTokenOut,
    ProductionItemOut,
    ProductionPostRequest,
    ProductionUpdateRequest,
    TokenStatusRequest,
    TokenVerifyRequest,
)
from services.kitchen import (
    get_daily_demand,
    get_daily_production,
    get_daily_tokens,
    record_production,
    transition_token_status,
    verify_token_code,
)

router = APIRouter(
    prefix="/api/v1",
    tags=["Kitchen Demand, Production & Tokens"],
)


@router.get("/kitchen/demand", response_model=list[DemandItemOut])
def get_demand(
    menu_date: date | None = Query(default=None),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    """Confirmed pre-order demand counts by dish and portion."""
    return get_daily_demand(menu_date)


@router.get("/kitchen/production", response_model=list[ProductionItemOut])
def get_production(
    menu_date: date | None = Query(default=None),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    """Per-dish demand (pre-orders by portion) and stock reconciliation for a day."""
    return get_daily_production(menu_date)


@router.post("/kitchen/production", response_model=ProductionItemOut)
def post_production(
    data: ProductionPostRequest,
    staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return record_production(
        meal_item_id=str(data.meal_item_id),
        planned_qty=data.planned_qty,
        prepared_qty=data.prepared_qty,
        actor_id=str(staff["id"]),
    )


@router.put("/kitchen/production/{meal_item_id}", response_model=ProductionItemOut)
def put_production(
    meal_item_id: UUID,
    data: ProductionUpdateRequest,
    staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return record_production(
        meal_item_id=str(meal_item_id),
        planned_qty=data.planned_qty,
        prepared_qty=data.prepared_qty,
        actor_id=str(staff["id"]),
    )


@router.get("/kitchen/tokens", response_model=list[KitchenTokenOut])
def get_tokens(
    menu_date: date | None = Query(default=None),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return get_daily_tokens(menu_date)


@router.post("/kitchen/tokens/verify", response_model=KitchenTokenOut)
@router.post("/tokens/verify", response_model=KitchenTokenOut)
def verify_token(
    data: TokenVerifyRequest,
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    """Look up a token from a typed code or a scanned QR payload."""
    return verify_token_code(data.code)


@router.patch("/kitchen/tokens/{booking_id}/status", response_model=KitchenTokenOut)
def set_token_status(
    booking_id: UUID,
    data: TokenStatusRequest,
    staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return transition_token_status(str(booking_id), data.status, str(staff["id"]))


@router.post("/attendance/{booking_id}/collect", response_model=KitchenTokenOut)
def collect_booking_attendance(
    booking_id: UUID,
    staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return transition_token_status(str(booking_id), "collected", str(staff["id"]))


@router.post("/attendance/{booking_id}/no-show", response_model=KitchenTokenOut)
def mark_booking_no_show(
    booking_id: UUID,
    staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return transition_token_status(str(booking_id), "no-show", str(staff["id"]))
