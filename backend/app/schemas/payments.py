from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

PaymentGatewayStatus = Literal[
    "created", "pending", "captured", "failed", "refund_pending", "refunded"
]


class PaymentConfigOut(BaseModel):
    payment_mode: Literal["test", "live"]
    razorpay_configured: bool
    cancellation_window_minutes: int
    pickup_grace_minutes: int
    online_preorder_discount_pct: int
    auto_refund_on_cancel: bool


class CreateRazorpayOrderRequest(BaseModel):
    booking_id: UUID
    idempotency_key: str | None = Field(default=None, max_length=128)


class CreateRazorpayOrderOut(BaseModel):
    payment_id: UUID
    booking_id: UUID
    razorpay_order_id: str
    key_id: str
    amount_paise: int
    currency: str
    payment_mode: Literal["test", "live"]
    status: PaymentGatewayStatus


class VerifyRazorpayPaymentRequest(BaseModel):
    booking_id: UUID
    razorpay_payment_id: str = Field(min_length=4, max_length=120)
    razorpay_signature: str = Field(min_length=16, max_length=256)
    razorpay_order_id: str | None = Field(default=None, max_length=120)


class PaymentOut(BaseModel):
    id: UUID
    booking_id: UUID
    user_id: UUID
    provider: str
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    amount_paise: int
    currency: str
    status: PaymentGatewayStatus
    gateway_mode: Literal["test", "live"]
    failure_reason: str = ""
    captured_at: datetime | None = None
    created_at: datetime


class RefundRequest(BaseModel):
    payment_id: UUID
    reason: str = Field(default="Cancelled within policy", max_length=300)
    amount_paise: int | None = Field(default=None, gt=0)
    idempotency_key: str | None = Field(default=None, max_length=128)


class RefundOut(BaseModel):
    id: UUID
    payment_id: UUID
    booking_id: UUID
    razorpay_refund_id: str | None = None
    amount_paise: int
    status: Literal["pending", "processed", "failed"]
    reason: str
    created_at: datetime


class ReconciliationRowOut(BaseModel):
    id: UUID
    booking_id: UUID
    token_code: str
    booking_status: str
    booking_payment_status: str
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    amount_paise: int
    payment_status: PaymentGatewayStatus
    gateway_mode: Literal["test", "live"]
    failure_reason: str = ""
    captured_at: datetime | None = None
    created_at: datetime
