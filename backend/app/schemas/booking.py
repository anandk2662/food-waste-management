from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

PortionSize = Literal["Half", "Regular", "Large"]
BookingStatus = Literal["ordered", "preparing", "ready", "collected", "cancelled"]
MealPeriod = Literal["breakfast", "lunch", "snacks", "dinner"]
PaymentMode = Literal["pay_at_counter", "online"]
PaymentStatus = Literal["pending", "paid"]


class BookingCreateRequest(BaseModel):
    menu_id: UUID
    meal_item_id: UUID
    pickup_slot_id: UUID
    portion: PortionSize = "Regular"
    quantity: int = Field(default=1, ge=1, le=5)
    choice_notes: str = Field(default="", max_length=250)
    payment_mode: PaymentMode = "pay_at_counter"


class CartCheckoutItemIn(BaseModel):
    menu_id: UUID
    meal_item_id: UUID
    pickup_slot_id: UUID
    portion: PortionSize = "Regular"
    quantity: int = Field(default=1, ge=1, le=5)
    choice_notes: str = Field(default="", max_length=250)


class CartCheckoutRequest(BaseModel):
    items: list[CartCheckoutItemIn] = Field(min_length=1, max_length=25)
    payment_mode: PaymentMode = "pay_at_counter"


class RackSlotUpdateRequest(BaseModel):
    # Keep rack names short and predictable; database constraints enforce the
    # same upper bound in SQL.
    rack_slot: str = Field(min_length=1, max_length=60)


class QrVerifyRequest(BaseModel):
    qr_payload: str = Field(min_length=1, max_length=200)
    preview_only: bool = False
    confirm_payment: bool = True


class QrVerifyOut(BaseModel):
    booking_id: UUID
    token_code: str
    student_name: str
    institutional_id: str
    role: Literal["student", "faculty"]
    item_name: str
    portion: PortionSize
    quantity: int
    total_price: float = 0.0
    payment_mode: PaymentMode = "pay_at_counter"
    payment_status: PaymentStatus = "pending"
    pickup_slot_label: str = ""
    choice_notes: str
    counter: str
    rack_slot: str
    redeemed_at: datetime | None = None


class BookingOut(BaseModel):
    id: UUID
    user_id: UUID
    menu_id: UUID
    menu_title: str
    meal_type: MealPeriod
    menu_date: date
    meal_item_id: UUID
    item_name: str
    artwork: str
    portion: PortionSize
    quantity: int
    total_price: float
    payment_mode: PaymentMode = "pay_at_counter"
    payment_status: PaymentStatus = "pending"
    choice_notes: str
    status: BookingStatus
    token_code: str
    issued_at: datetime
    redeemed_at: datetime | None = None
    pickup_slot_id: UUID
    pickup_slot_label: str
    counter: str
    rack_slot: str
    queue_position: int | None = None
    est_wait_mins: int | None = None
    cutoff_at: datetime
    can_cancel: bool
    feedback_submitted: bool = False
    created_at: datetime


class BookingTokenOut(BaseModel):
    booking_id: UUID
    token_code: str
    token_status: Literal["active", "redeemed", "invalidated"]
    booking_status: BookingStatus
    issued_at: datetime
    redeemed_at: datetime | None = None
    pickup_slot_label: str
    counter: str
    rack_slot: str
    item_name: str
    portion: PortionSize
    quantity: int
    total_price: float = 0.0
    payment_mode: PaymentMode = "pay_at_counter"
    payment_status: PaymentStatus = "pending"
    qr_payload: str
