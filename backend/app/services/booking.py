from datetime import datetime, timezone

from fastapi import HTTPException, status

from core.tokens import build_qr_payload
from repository.booking import (
    assign_booking_rack,
    cancel_booking_with_token,
    create_booking_with_token,
    create_cart_bookings_with_tokens,
    get_booking_detail_raw,
    list_bookings_raw,
    verify_booking_qr,
)
from schemas.booking import BookingCreateRequest, CartCheckoutRequest
from services.notifications import notify_user


def _validate_payment_mode(payment_mode: str) -> None:
    if payment_mode != "online":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Pay at Counter is disabled for advance pre-orders to prevent fake bookings. "
                "Please complete online payment."
            ),
        )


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
    _validate_payment_mode(data.payment_mode)
    created = create_booking_with_token(
        user_id=str(current_user["id"]),
        menu_id=str(data.menu_id),
        meal_item_id=str(data.meal_item_id),
        pickup_slot_id=str(data.pickup_slot_id),
        portion=data.portion,
        quantity=data.quantity,
        choice_notes=data.choice_notes,
        payment_mode=data.payment_mode,
    )
    notify_user(
        user_id=str(current_user["id"]),
        notif_type="waste_impact",
        title=f"Token {created['token_code']} Issued",
        message=(
            f"{created['quantity']}x {created['item_name']} ({created['portion']}) "
            f"reserved for {created['pickup_slot_label']} at {created['counter']}. "
            f"Pre-paid ₹{created['total_price']:.0f} — ready for QR rack pickup."
        ),
    )
    return _enrich_booking(created, datetime.now(timezone.utc))


def place_cart_bookings(data: CartCheckoutRequest, current_user: dict) -> list[dict]:
    _validate_payment_mode(data.payment_mode)
    created_rows = create_cart_bookings_with_tokens(
        user_id=str(current_user["id"]),
        items=[item.model_dump() for item in data.items],
        payment_mode=data.payment_mode,
    )
    now = datetime.now(timezone.utc)
    if created_rows:
        total_paid = sum(float(r["total_price"]) for r in created_rows)
        tokens_str = ", ".join(r["token_code"] for r in created_rows)
        notify_user(
            user_id=str(current_user["id"]),
            notif_type="waste_impact",
            title=f"{len(created_rows)} Cart Items Pre-Ordered",
            message=(
                f"Tokens issued: {tokens_str}. "
                f"Pre-paid ₹{total_paid:.0f} — show your QR pass at pickup."
            ),
        )
    return [_enrich_booking(r, now) for r in created_rows]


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
    notify_user(
        user_id=str(current_user["id"]),
        notif_type="reminder",
        title=f"Booking {updated['token_code']} Cancelled",
        message=f"Your pre-order for {updated['item_name']} was cancelled before cutoff.",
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
        "total_price": row["total_price"],
        "payment_mode": row.get("payment_mode", "pay_at_counter"),
        "payment_status": row.get("payment_status", "pending"),
        "qr_payload": build_qr_payload(row["token_code"], str(row["id"])),
    }


def assign_rack(booking_id: str, rack_slot: str) -> dict:
    updated = assign_booking_rack(booking_id, rack_slot)
    notify_user(
        user_id=str(updated["user_id"]),
        notif_type="ready",
        title="Meal Ready for Pickup!",
        message=(
            f"{updated['item_name']} ({updated['token_code']}) is placed in "
            f"{updated['rack_slot']} at {updated['counter']}."
        ),
    )
    return _enrich_booking(updated, datetime.now(timezone.utc))


def verify_qr(
    qr_payload: str,
    actor_id: str | None = None,
    preview_only: bool = False,
    confirm_payment: bool = True,
) -> dict:
    redeemed = verify_booking_qr(
        qr_payload,
        actor_id=actor_id,
        preview_only=preview_only,
        confirm_payment=confirm_payment,
    )
    if not preview_only:
        notify_user(
            user_id=str(redeemed.get("user_id") or ""),
            notif_type="feedback",
            title="Meal Collected — Share Feedback",
            message=f"Hope you enjoyed {redeemed['item_name']}! Rate your portion size.",
        )
    return redeemed
