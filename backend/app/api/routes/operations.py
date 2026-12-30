"""Counter orders, waste, redistribution and analytics trend endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from core.dependencies import STAFF_ROLES, require_roles
from schemas.kitchen import (
    CounterOrderCreateRequest,
    CounterOrderOut,
    CounterOrderStatusRequest,
    RedistributionCreateRequest,
    RedistributionRecordOut,
    WasteCreateRequest,
    WasteRecordOut,
    WasteTrendPoint,
)
from services.operations import (
    advance_counter_order_service,
    collect_counter_order_service,
    create_counter_order_service,
    get_counter_orders_service,
    get_redistribution_records_service,
    get_waste_records_service,
    get_waste_trend_service,
    record_redistribution_service,
    record_waste_service,
    update_counter_order_status_service,
)

router = APIRouter(prefix="/api/v1", tags=["Counter, Waste & Analytics"])

staff_only = require_roles(*STAFF_ROLES)


@router.get("/counter-orders", response_model=list[CounterOrderOut])
def get_counter_orders(_staff: dict = Depends(staff_only)):
    return get_counter_orders_service()


@router.post("/counter-orders", response_model=CounterOrderOut, status_code=status.HTTP_201_CREATED)
def post_counter_order(data: CounterOrderCreateRequest, staff: dict = Depends(staff_only)):
    lines = [(str(line.meal_item_id), line.quantity) for line in data.items]
    return create_counter_order_service(
        lines,
        str(staff["id"]),
        payment_method=data.payment_method,
        payment_confirmed=data.payment_confirmed,
        idempotency_key=data.idempotency_key,
    )


@router.patch("/counter-orders/{order_id}", response_model=CounterOrderOut)
def update_counter_order_status(
    order_id: UUID,
    data: CounterOrderStatusRequest,
    _staff: dict = Depends(staff_only),
):
    return update_counter_order_status_service(str(order_id), data.status)


@router.patch("/counter-orders/{order_id}/advance", response_model=CounterOrderOut)
def patch_counter_order(order_id: UUID, _staff: dict = Depends(staff_only)):
    return advance_counter_order_service(str(order_id))


@router.post("/counter-orders/{order_id}/collect", response_model=CounterOrderOut)
def collect_counter_order(order_id: UUID, _staff: dict = Depends(staff_only)):
    return collect_counter_order_service(str(order_id))


@router.get("/waste", response_model=list[WasteRecordOut])
def get_waste(_staff: dict = Depends(staff_only)):
    return get_waste_records_service()


@router.post("/waste", response_model=WasteRecordOut, status_code=status.HTTP_201_CREATED)
def post_waste(data: WasteCreateRequest, staff: dict = Depends(staff_only)):
    return record_waste_service(
        meal_item_id=str(data.meal_item_id),
        quantity=data.quantity,
        reason=data.reason,
        actor_id=str(staff["id"]),
    )


@router.get("/redistribution", response_model=list[RedistributionRecordOut])
def get_redistribution(_staff: dict = Depends(staff_only)):
    return get_redistribution_records_service()


@router.post(
    "/redistribution",
    response_model=RedistributionRecordOut,
    status_code=status.HTTP_201_CREATED,
)
def post_redistribution(data: RedistributionCreateRequest, staff: dict = Depends(staff_only)):
    return record_redistribution_service(
        meal_item_id=str(data.meal_item_id),
        quantity=data.quantity,
        destination=data.destination,
        actor_id=str(staff["id"]),
    )


@router.get("/analytics/waste-trend", response_model=list[WasteTrendPoint])
def get_waste_trend(
    days: int = Query(default=7, ge=1, le=60),
    _staff: dict = Depends(staff_only),
):
    return get_waste_trend_service(days)
