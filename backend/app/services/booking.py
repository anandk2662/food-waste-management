from datetime import datetime, timezone

from fastapi import HTTPException, status

from core.tokens import build_qr_payload
from repository.booking import (
    assign_booking_rack,
    cancel_booking_with_token,
    create_booking_with_token,
    get_booking_detail_raw,
    list_bookings_raw,
    verify_booking_qr,
)
from schemas.booking import BookingCreateRequest


def _enrich_booking(row: dict, now: datetime) -> dict:
    can_cancel = row["status"] == "ordered" and now < row["cutoff_at"]
    q_pos = row.get("queue_position")
    est_wait = q_pos * 1 if q_pos is not None else None

    return {
        **row,
        "can_cancel": can_cancel,
        "est_wait_mins": est_wait,
    }


def place_booking(data: BookingCreateRequest, current_user: dict) -> dict:
    created = create_booking_with_token(
        user_id=str(current_user["id"]),
        menu_id=str(data.menu_id),
        meal_item_id=str(data.meal_item_id),
        pickup_slot_id=str(data.pickup_slot_id),
        portion=data.portion,
        quantity=data.quantity,
        choice_notes=data.choice_notes,
    )
    return _enrich_booking(created, datetime.now(timezone.utc))


def list_bookings(current_user: dict, status_filter: str | None = None) -> list[dict]:
    is_staff = current_user["role"] in ("kitchen", "counter", "admin")
    rows = list_bookings_raw(
        user_id=None if is_staff else str(current_user["id"]),
        status_filter=status_filter,
    )
    now = datetime.now(timezone.utc)
    return [_enrich_booking(r, now) for r in rows]


def get_booking(booking_id: str, current_user: dict) -> dict:
    row = get_booking_detail_raw(booking_id)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found",
        )

    is_staff = current_user["role"] in ("kitchen", "counter", "admin")
    if not is_staff and str(row["user_id"]) != str(current_user["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own bookings",
        )

    return _enrich_booking(row, datetime.now(timezone.utc))


def cancel_booking(booking_id: str, current_user: dict) -> dict:
    updated = cancel_booking_with_token(
        booking_id=booking_id,
        user_id=str(current_user["id"]),
    )
    return _enrich_booking(updated, datetime.now(timezone.utc))


def get_booking_token(booking_id: str, current_user: dict) -> dict:
    row = get_booking_detail_raw(booking_id)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found",
        )

    if str(row["user_id"]) != str(current_user["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view tokens for your own bookings",
        )

    return {
        "booking_id": row["id"],
        "token_code": row["token_code"],
        "token_status": row["token_status"],
        "booking_status": row["status"],
        "issued_at": row["issued_at"],
        "redeemed_at": row["redeemed_at"],
        "pickup_slot_label": row["pickup_slot_label"],
        "counter": row["counter"],
        "rack_slot": row["rack_slot"],
        "item_name": row["item_name"],
        "portion": row["portion"],
        "quantity": row["quantity"],
        "qr_payload": build_qr_payload(row["token_code"], str(row["id"])),
    }


def assign_rack(booking_id: str, rack_slot: str) -> dict:
    return assign_booking_rack(booking_id, rack_slot)


def verify_qr(qr_payload: str) -> dict:
    return verify_booking_qr(qr_payload)
