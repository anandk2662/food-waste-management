from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from core.dependencies import KITCHEN_ROLES, STAFF_ROLES, require_roles
from db.connection import get_connection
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


@router.get("/display/board")
def get_pickup_display_board():
    """Sanitized token board for TV/monitor near pickup counter (no customer PII)."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT mt.code AS token_code,
                       mi.name AS item_name,
                       b.quantity,
                       ps.counter,
                       COALESCE(b.rack_slot, 'Unassigned') AS rack_slot,
                       b.status,
                       'ONLINE' AS source,
                       b.updated_at
                FROM bookings b
                JOIN meal_tokens mt ON mt.booking_id = b.id
                JOIN meal_items mi ON mi.id = b.meal_item_id
                JOIN pickup_slots ps ON ps.id = b.pickup_slot_id
                WHERE b.status IN ('ready', 'collected')
                  AND b.updated_at >= NOW() - INTERVAL '4 hours'
                ORDER BY
                    CASE b.status WHEN 'ready' THEN 0 ELSE 1 END,
                    b.updated_at DESC
                LIMIT 40;
                """
            )
            booking_rows = cur.fetchall()

            cur.execute(
                """
                SELECT COALESCE(co.pickup_token, 'WLK-' || co.order_no) AS token_code,
                       'Counter Order' AS item_name,
                       COALESCE(SUM(coi.quantity), 0)::int AS quantity,
                       'Counter' AS counter,
                       'POS Rack' AS rack_slot,
                       co.status,
                       'WALK_IN' AS source,
                       co.updated_at
                FROM counter_orders co
                JOIN counter_order_items coi ON coi.counter_order_id = co.id
                WHERE co.status IN ('ready', 'collected')
                  AND co.updated_at >= NOW() - INTERVAL '4 hours'
                GROUP BY co.id
                ORDER BY
                    CASE co.status WHEN 'ready' THEN 0 ELSE 1 END,
                    co.updated_at DESC
                LIMIT 20;
                """
            )
            walkin_rows = cur.fetchall()

    ready = [r for r in (*booking_rows, *walkin_rows) if r["status"] == "ready"]
    collected = [r for r in (*booking_rows, *walkin_rows) if r["status"] == "collected"][:12]
    return {"ready": ready, "recently_collected": collected}


@router.post("/attendance/{booking_id}/no-show", response_model=KitchenTokenOut)
def mark_booking_no_show(
    booking_id: UUID,
    staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return transition_token_status(str(booking_id), "no-show", str(staff["id"]))
