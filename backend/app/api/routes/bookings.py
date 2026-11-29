from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from core.dependencies import get_current_user, require_roles
from schemas.booking import (
    BookingCreateRequest,
    BookingOut,
    BookingStatus,
    BookingTokenOut,
)
from services.booking import (
    cancel_booking,
    get_booking,
    get_booking_token,
    list_bookings,
    place_booking,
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


@router.get("/{booking_id}/token", response_model=BookingTokenOut)
def get_user_booking_token(
    booking_id: UUID,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return get_booking_token(str(booking_id), current_user)
