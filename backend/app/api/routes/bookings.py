from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status

from core.config import settings
from core.dependencies import get_current_user, require_roles
from core.rate_limit import check_rate_limit
from schemas.booking import (
    BookingCreateRequest,
    BookingOut,
    BookingStatus,
    BookingTokenOut,
    CartCheckoutRequest,
    QrVerifyOut,
    QrVerifyRequest,
    RackSlotUpdateRequest,
)
from services.booking import (
    assign_rack,
    cancel_booking,
    get_booking,
    get_booking_token,
    list_bookings,
    place_booking,
    place_cart_bookings,
    verify_qr,
)

router = APIRouter(
    prefix="/api/v1/bookings",
    tags=["Bookings"],
)


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    data: BookingCreateRequest,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return place_booking(data, current_user)


@router.post("/checkout-cart", response_model=list[BookingOut], status_code=status.HTTP_201_CREATED)
def checkout_cart(
    data: CartCheckoutRequest,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return place_cart_bookings(data, current_user)


@router.post("/verify-qr", response_model=QrVerifyOut)
def verify_booking_qr(
    data: QrVerifyRequest,
    request: Request,
    current_user: dict = Depends(require_roles("kitchen", "counter", "admin")),
):
    check_rate_limit(request, "qr_verify", settings.qr_rate_limit_per_minute)
    if data.preview_only or not data.confirm_payment:
        return verify_qr(
            data.qr_payload,
            actor_id=str(current_user["id"]),
            preview_only=data.preview_only,
            confirm_payment=data.confirm_payment,
        )
    return verify_qr(data.qr_payload, actor_id=str(current_user["id"]))


@router.get("", response_model=list[BookingOut])
def get_bookings(
    status_filter: BookingStatus | None = Query(default=None, alias="status"),
    current_user: dict = Depends(get_current_user),
):
    return list_bookings(current_user, status_filter=status_filter)


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking_detail(
    booking_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    return get_booking(str(booking_id), current_user)


@router.patch("/{booking_id}/cancel", response_model=BookingOut)
def cancel_user_booking(
    booking_id: UUID,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return cancel_booking(str(booking_id), current_user)


@router.patch("/{booking_id}/rack", response_model=BookingOut)
def assign_booking_rack(
    booking_id: UUID,
    data: RackSlotUpdateRequest,
    current_user: dict = Depends(require_roles("kitchen", "counter", "admin")),
):
    return assign_rack(str(booking_id), data.rack_slot)


@router.get("/{booking_id}/token", response_model=BookingTokenOut)
def get_user_booking_token(
    booking_id: UUID,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return get_booking_token(str(booking_id), current_user)
