"""Counter orders, waste, redistribution and analytics endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from core.dependencies import STAFF_ROLES, require_roles
from repository.operations import (
    advance_counter_order,
    create_counter_order,
    create_redistribution,
    create_waste,
    list_counter_orders,
    list_redistribution,
    list_waste,
    waste_trend,
)
from schemas.kitchen import (
    CounterOrderCreateRequest,
    CounterOrderOut,
    RedistributionCreateRequest,
    RedistributionRecordOut,
    WasteCreateRequest,
    WasteRecordOut,
    WasteTrendPoint,
)

router = APIRouter(prefix="/api/v1", tags=["Counter, Waste & Analytics"])

staff_only = require_roles(*STAFF_ROLES)


@router.get("/counter-orders", response_model=list[CounterOrderOut])
def get_counter_orders(_staff: dict = Depends(staff_only)):
    return list_counter_orders()


@router.post("/counter-orders", response_model=CounterOrderOut, status_code=status.HTTP_201_CREATED)
def post_counter_order(data: CounterOrderCreateRequest, staff: dict = Depends(staff_only)):
    lines = [(str(line.meal_item_id), line.quantity) for line in data.items]
    return create_counter_order(lines, str(staff["id"]))


@router.patch("/counter-orders/{order_id}/advance", response_model=CounterOrderOut)
def patch_counter_order(order_id: UUID, _staff: dict = Depends(staff_only)):
    return advance_counter_order(str(order_id))


@router.get("/waste", response_model=list[WasteRecordOut])
def get_waste(_staff: dict = Depends(staff_only)):
    return list_waste()


@router.post("/waste", response_model=WasteRecordOut, status_code=status.HTTP_201_CREATED)
def post_waste(data: WasteCreateRequest, staff: dict = Depends(staff_only)):
    return create_waste(str(data.meal_item_id), data.quantity, data.reason, str(staff["id"]))


@router.get("/redistribution", response_model=list[RedistributionRecordOut])
def get_redistribution(_staff: dict = Depends(staff_only)):
    return list_redistribution()


@router.post(
    "/redistribution",
    response_model=RedistributionRecordOut,
    status_code=status.HTTP_201_CREATED,
)
def post_redistribution(data: RedistributionCreateRequest, staff: dict = Depends(staff_only)):
    return create_redistribution(
        str(data.meal_item_id), data.quantity, data.destination, str(staff["id"])
    )


@router.get("/analytics/waste-trend", response_model=list[WasteTrendPoint])
def get_waste_trend(
    days: int = Query(default=7, ge=1, le=60),
    _staff: dict = Depends(staff_only),
):
    return waste_trend(days)
