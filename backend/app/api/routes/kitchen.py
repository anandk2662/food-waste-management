from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.dependencies import KITCHEN_ROLES, STAFF_ROLES, require_roles
from core.tokens import parse_token_input
from repository.kitchen import (
    get_token_by_code,
    list_production,
    list_tokens,
    update_token_status,
    upsert_production,
)
from schemas.kitchen import (
    KitchenTokenOut,
    ProductionItemOut,
    ProductionUpdateRequest,
    TokenStatusRequest,
    TokenVerifyRequest,
)

router = APIRouter(
    prefix="/api/v1/kitchen",
    tags=["Kitchen Demand, Production & Tokens"],
)


@router.get("/production", response_model=list[ProductionItemOut])
def get_production(
    menu_date: date | None = Query(default=None),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    """Per-dish demand (pre-orders by portion) and stock reconciliation for a day."""
    return list_production(menu_date or date.today())


@router.put("/production/{meal_item_id}", response_model=ProductionItemOut)
def put_production(
    meal_item_id: UUID,
    data: ProductionUpdateRequest,
    staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return upsert_production(str(meal_item_id), data.planned_qty, data.prepared_qty, str(staff["id"]))


@router.get("/tokens", response_model=list[KitchenTokenOut])
def get_tokens(
    menu_date: date | None = Query(default=None),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return list_tokens(menu_date or date.today())


@router.post("/tokens/verify", response_model=KitchenTokenOut)
def verify_token(
    data: TokenVerifyRequest,
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    """Look up a token from a typed code or a scanned QR payload."""
    token = get_token_by_code(parse_token_input(data.code))
    if not token:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Token not found")
    return token


@router.patch("/tokens/{booking_id}/status", response_model=KitchenTokenOut)
def set_token_status(
    booking_id: UUID,
    data: TokenStatusRequest,
    staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return update_token_status(str(booking_id), data.status, str(staff["id"]))
