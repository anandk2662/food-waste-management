"""Razorpay payment, verification, webhook, refund & reconciliation endpoints."""

from fastapi import APIRouter, Depends, Header, Query, Request

from core.dependencies import require_roles
from schemas.payments import (
    CreateRazorpayOrderOut,
    CreateRazorpayOrderRequest,
    PaymentConfigOut,
    PaymentOut,
    ReconciliationRowOut,
    RefundOut,
    RefundRequest,
    VerifyRazorpayPaymentRequest,
)
from services.payments import (
    create_razorpay_order_service,
    get_payment_config,
    handle_razorpay_webhook_service,
    initiate_refund_service,
    reconcile_payments_service,
    verify_razorpay_payment_service,
)

router = APIRouter(tags=["Payments (Razorpay)"])


@router.get("/api/v1/payments/config", response_model=PaymentConfigOut)
@router.get("/api/payments/config", response_model=PaymentConfigOut)
def payment_config():
    return get_payment_config()


@router.post("/api/v1/payments/razorpay/create-order", response_model=CreateRazorpayOrderOut)
@router.post("/api/payments/razorpay/create-order", response_model=CreateRazorpayOrderOut)
def create_razorpay_order(
    data: CreateRazorpayOrderRequest,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return create_razorpay_order_service(data, current_user)


@router.post("/api/v1/payments/razorpay/verify", response_model=PaymentOut)
@router.post("/api/payments/razorpay/verify", response_model=PaymentOut)
def verify_razorpay_payment(
    data: VerifyRazorpayPaymentRequest,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return verify_razorpay_payment_service(data, current_user)


@router.post("/api/v1/payments/razorpay/webhook")
@router.post("/api/payments/razorpay/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default=""),
    x_razorpay_event_id: str = Header(default=""),
):
    raw_body = await request.body()
    return handle_razorpay_webhook_service(
        raw_body=raw_body,
        signature_header=x_razorpay_signature,
        event_id_header=x_razorpay_event_id,
    )


@router.post("/api/v1/payments/razorpay/refund", response_model=RefundOut)
@router.post("/api/payments/razorpay/refund", response_model=RefundOut)
def refund_razorpay_payment(
    data: RefundRequest,
    admin: dict = Depends(require_roles("admin")),
):
    return initiate_refund_service(data, admin)


@router.get("/api/v1/payments/reconcile", response_model=list[ReconciliationRowOut])
@router.get("/api/payments/reconcile", response_model=list[ReconciliationRowOut])
def reconcile_payments(
    limit: int = Query(default=100, ge=1, le=500),
    _admin: dict = Depends(require_roles("admin")),
):
    return reconcile_payments_service(limit=limit)
