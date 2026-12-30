"""Payment orchestration: Razorpay Standard Checkout, verification, webhooks & refunds."""

import json
import logging

from fastapi import HTTPException, status

from core.config import settings
from repository.payments import (
    create_payment_attempt,
    get_active_payment_for_booking,
    get_booking_for_payment,
    get_existing_refund,
    get_payment_by_id,
    insert_refund,
    list_reconciliation_rows,
    mark_payment_captured,
    mark_payment_failed,
    record_webhook_event,
    update_refund_status,
)
from schemas.payments import CreateRazorpayOrderRequest, RefundRequest, VerifyRazorpayPaymentRequest
from services.audit import record_audit_log
from services.events import event_hub
from services.notifications import notify_user
from services.razorpay_client import (
    create_gateway_order,
    create_gateway_refund,
    verify_payment_signature,
    verify_webhook_signature,
)

logger = logging.getLogger(__name__)


def get_payment_config() -> dict:
    return {
        "payment_mode": settings.payment_mode,
        "razorpay_configured": settings.razorpay_configured,
        "cancellation_window_minutes": settings.cancellation_window_minutes,
        "pickup_grace_minutes": settings.pickup_grace_minutes,
        "online_preorder_discount_pct": settings.online_preorder_discount_pct,
        "auto_refund_on_cancel": settings.auto_refund_on_cancel,
    }


def create_razorpay_order_service(data: CreateRazorpayOrderRequest, current_user: dict) -> dict:
    booking_id = str(data.booking_id)
    booking = get_booking_for_payment(booking_id)
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    if str(booking["user_id"]) != str(current_user["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only initiate payment for your own booking",
        )
    if booking["status"] in ("cancelled", "expired", "no_show", "collected"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pay for a {booking['status']} order",
        )
    if booking["payment_status"] == "paid":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This order is already paid",
        )

    amount_paise = int(booking["total_amount_paise"])
    if amount_paise <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid order amount for online payment",
        )

    # Reuse existing open Razorpay order attempt to avoid duplicates from repeated clicks
    existing = get_active_payment_for_booking(booking_id)
    if existing and existing.get("razorpay_order_id") and existing["status"] in ("created", "pending"):
        return {
            "payment_id": existing["id"],
            "booking_id": existing["booking_id"],
            "razorpay_order_id": existing["razorpay_order_id"],
            "key_id": settings.razorpay_key_id.strip(),
            "amount_paise": existing["amount_paise"],
            "currency": existing["currency"],
            "payment_mode": existing["gateway_mode"],
            "status": existing["status"],
        }

    gw_order = create_gateway_order(
        amount_paise=amount_paise,
        currency="INR",
        receipt=str(booking["token_code"]),
        notes={"booking_id": booking_id, "token_code": str(booking["token_code"])},
    )
    rzp_order_id = str(gw_order.get("id") or "")
    if not rzp_order_id:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Razorpay did not return an order ID",
        )

    payment = create_payment_attempt(
        booking_id=booking_id,
        user_id=str(current_user["id"]),
        razorpay_order_id=rzp_order_id,
        amount_paise=amount_paise,
        currency="INR",
        gateway_mode=settings.payment_mode,
        idempotency_key=data.idempotency_key,
    )
    return {
        "payment_id": payment["id"],
        "booking_id": payment["booking_id"],
        "razorpay_order_id": payment["razorpay_order_id"],
        "key_id": settings.razorpay_key_id.strip(),
        "amount_paise": payment["amount_paise"],
        "currency": payment["currency"],
        "payment_mode": payment["gateway_mode"],
        "status": payment["status"],
    }


def verify_razorpay_payment_service(data: VerifyRazorpayPaymentRequest, current_user: dict) -> dict:
    booking_id = str(data.booking_id)
    booking = get_booking_for_payment(booking_id)
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if str(booking["user_id"]) != str(current_user["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only verify payment for your own booking",
        )

    payment = get_active_payment_for_booking(booking_id)
    if not payment or not payment.get("razorpay_order_id"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Razorpay order found for this booking",
        )

    # Always verify using the Razorpay order ID stored in PostgreSQL
    stored_order_id = str(payment["razorpay_order_id"])
    if data.razorpay_order_id and data.razorpay_order_id != stored_order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Order ID mismatch during payment verification",
        )

    if not verify_payment_signature(
        razorpay_order_id=stored_order_id,
        razorpay_payment_id=data.razorpay_payment_id,
        razorpay_signature=data.razorpay_signature,
    ):
        mark_payment_failed(
            razorpay_order_id=stored_order_id,
            razorpay_payment_id=data.razorpay_payment_id,
            failure_reason="Invalid HMAC signature",
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payment signature",
        )

    updated = mark_payment_captured(
        razorpay_order_id=stored_order_id,
        razorpay_payment_id=data.razorpay_payment_id,
        razorpay_signature=data.razorpay_signature,
        actor_id=str(current_user["id"]),
    )
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment record missing")

    notify_user(
        user_id=str(current_user["id"]),
        notif_type="waste_impact",
        title=f"Payment Confirmed — {booking['token_code']}",
        message=f"₹{booking['total_amount_paise'] / 100:.0f} received via Razorpay. Your meal is confirmed!",
    )
    event_hub.publish(
        "order_updated",
        {"booking_id": booking_id, "payment_status": "paid"},
        target_user_id=str(current_user["id"]),
    )
    return updated


def handle_razorpay_webhook_service(
    *,
    raw_body: bytes,
    signature_header: str,
    event_id_header: str = "",
) -> dict:
    if not verify_webhook_signature(raw_body=raw_body, signature_header=signature_header):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature",
        )

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed webhook JSON body",
        ) from exc

    event_type = str(payload.get("event") or "")
    event_id = event_id_header.strip() or f"{event_type}:{payload.get('created_at', '')}"
    if not event_type:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing webhook event")

    is_new = record_webhook_event(
        provider="razorpay",
        event_id=event_id,
        event_type=event_type,
        payload=payload,
    )
    if not is_new:
        return {"status": "duplicate", "event_id": event_id}

    entity = (
        payload.get("payload", {}).get("payment", {}).get("entity")
        or payload.get("payload", {}).get("order", {}).get("entity")
        or {}
    )
    rzp_order_id = str(entity.get("order_id") or entity.get("id") or "")
    rzp_payment_id = str(entity.get("id") or "") if "payment" in event_type else ""
    amount_paise = entity.get("amount")

    if event_type in ("payment.captured", "order.paid") and rzp_order_id:
        captured = mark_payment_captured(
            razorpay_order_id=rzp_order_id,
            razorpay_payment_id=rzp_payment_id or f"wh_{event_id[:20]}",
        )
        if captured and amount_paise is not None and int(amount_paise) != int(captured["amount_paise"]):
            logger.warning(
                "Razorpay amount mismatch on order %s (gateway=%s db=%s)",
                rzp_order_id,
                amount_paise,
                captured["amount_paise"],
            )
        if captured:
            event_hub.publish(
                "order_updated",
                {"booking_id": str(captured["booking_id"]), "payment_status": "paid"},
                target_user_id=str(captured["user_id"]),
            )
    elif event_type == "payment.failed" and rzp_order_id:
        mark_payment_failed(
            razorpay_order_id=rzp_order_id,
            razorpay_payment_id=rzp_payment_id,
            failure_reason=str(entity.get("error_description") or "Payment failed"),
        )
    elif event_type in ("refund.processed", "refund.failed"):
        refund_entity = payload.get("payload", {}).get("refund", {}).get("entity") or {}
        rzp_refund_id = str(refund_entity.get("id") or "")
        if rzp_refund_id:
            update_refund_status(
                rzp_refund_id,
                "processed" if event_type == "refund.processed" else "failed",
            )

    return {"status": "processed", "event": event_type, "event_id": event_id}


def initiate_refund_service(data: RefundRequest, admin_user: dict) -> dict:
    payment = get_payment_by_id(str(data.payment_id))
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")
    if payment["status"] != "captured":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot refund a payment with status '{payment['status']}'",
        )

    existing = get_existing_refund(str(payment["id"]), data.idempotency_key)
    if existing:
        return existing

    refund_amount = data.amount_paise if data.amount_paise is not None else int(payment["amount_paise"])
    if refund_amount > int(payment["amount_paise"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Refund amount cannot exceed captured payment amount",
        )

    gw_refund = create_gateway_refund(
        razorpay_payment_id=str(payment["razorpay_payment_id"]),
        amount_paise=refund_amount,
        notes={"booking_id": str(payment["booking_id"]), "reason": data.reason[:120]},
    )
    rzp_refund_id = str(gw_refund.get("id") or "")
    refund_status = "processed" if gw_refund.get("status") == "processed" else "pending"

    created = insert_refund(
        payment_id=str(payment["id"]),
        booking_id=str(payment["booking_id"]),
        razorpay_refund_id=rzp_refund_id,
        amount_paise=refund_amount,
        status=refund_status,
        reason=data.reason,
        initiated_by=str(admin_user["id"]),
        idempotency_key=data.idempotency_key,
    )
    record_audit_log(
        actor_id=str(admin_user["id"]),
        actor_role=str(admin_user["role"]),
        action="payment_refund_initiated",
        entity_type="payment",
        entity_id=str(payment["id"]),
        details={"amount_paise": refund_amount, "reason": data.reason, "refund_id": rzp_refund_id},
    )
    return created


def reconcile_payments_service(limit: int = 100) -> list[dict]:
    return list_reconciliation_rows(limit=limit)
