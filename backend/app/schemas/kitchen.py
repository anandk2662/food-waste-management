from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

MealPeriod = Literal["breakfast", "lunch", "snacks", "dinner"]
PortionSize = Literal["Half", "Regular", "Large"]
TokenStatus = Literal["ordered", "preparing", "ready", "collected", "no-show", "cancelled"]
TokenAction = Literal["preparing", "ready", "collected", "no-show"]
CounterStatus = Literal["preparing", "ready", "collected"]
WasteReason = Literal["overproduction", "spoilage", "damaged", "customer_leftovers", "other"]
PortionFit = Literal["Just Right", "Too Large", "Too Small"]


# ---------- Production / demand ----------
class ProductionItemOut(BaseModel):
    id: UUID
    menu_id: UUID
    menu_date: date
    meal_period: MealPeriod
    name: str
    unit: str
    price: float
    card_bg: str
    is_available: bool = True
    surplus_discount_pct: int = 0
    preorder_half: int
    preorder_regular: int
    preorder_large: int
    planned_qty: int
    actual_prepared_qty: int
    served_preorder: int
    served_counter: int
    wasted_qty: int
    redistributed_qty: int
    remaining_qty: int


class DemandItemOut(BaseModel):
    meal_item_id: UUID
    menu_id: UUID
    menu_date: date
    meal_period: MealPeriod
    name: str
    unit: str
    preorder_half: int
    preorder_regular: int
    preorder_large: int
    total_preorders: int


class ProductionUpdateRequest(BaseModel):
    planned_qty: int = Field(ge=0, le=100000)
    prepared_qty: int = Field(ge=0, le=100000)


class ProductionPostRequest(BaseModel):
    meal_item_id: UUID
    planned_qty: int = Field(ge=0, le=100000)
    prepared_qty: int = Field(ge=0, le=100000)


# ---------- Tokens ----------
class KitchenTokenOut(BaseModel):
    id: UUID
    token_code: str
    customer_name: str
    customer_role: str
    institutional_id: str
    item_name: str
    portion: PortionSize
    quantity: int
    total_price: float = 0.0
    payment_mode: Literal["pay_at_counter", "online"] = "pay_at_counter"
    payment_status: Literal["pending", "paid"] = "pending"
    pickup_slot: str
    counter: str
    rack_slot: str = "Unassigned"
    status: TokenStatus
    token_status: Literal["active", "redeemed", "invalidated"]
    issued_at: datetime
    redeemed_at: datetime | None = None
    menu_date: date
    meal_type: MealPeriod


class TokenVerifyRequest(BaseModel):
    # Accepts a hand-typed code or a scanned QR payload.
    code: str = Field(min_length=1, max_length=200)


class TokenStatusRequest(BaseModel):
    status: TokenAction


# ---------- Counter orders ----------
class CounterOrderLineIn(BaseModel):
    meal_item_id: UUID
    quantity: int = Field(ge=1, le=100)


class CounterOrderCreateRequest(BaseModel):
    items: list[CounterOrderLineIn] = Field(min_length=1, max_length=30)
    payment_method: Literal["CASH", "COUNTER_UPI"] = "CASH"
    payment_confirmed: bool = True
    idempotency_key: str | None = Field(default=None, max_length=128)


class CounterOrderStatusRequest(BaseModel):
    status: Literal["preparing", "ready"]


class CounterOrderLineOut(BaseModel):
    item_id: UUID
    name: str
    quantity: int
    price: float


class CounterOrderOut(BaseModel):
    id: UUID
    order_number: str
    pickup_token: str = ""
    items: list[CounterOrderLineOut]
    total_amount: float
    total_amount_paise: int = 0
    payment_method: Literal["CASH", "COUNTER_UPI"] = "CASH"
    payment_status: Literal["pending", "paid"] = "paid"
    status: CounterStatus
    created_at: datetime
    created_by: str


# ---------- Waste & redistribution ----------
class WasteCreateRequest(BaseModel):
    meal_item_id: UUID
    quantity: int = Field(ge=1, le=100000)
    reason: WasteReason


class WasteRecordOut(BaseModel):
    id: UUID
    item_id: UUID
    item_name: str
    meal_period: MealPeriod
    quantity: int
    unit: str
    reason: WasteReason
    recorded_by: str
    recorded_at: datetime


class RedistributionCreateRequest(BaseModel):
    meal_item_id: UUID
    quantity: int = Field(ge=1, le=100000)
    destination: str = Field(min_length=2, max_length=150)


class RedistributionRecordOut(BaseModel):
    id: UUID
    item_id: UUID
    item_name: str
    quantity: int
    unit: str
    destination: str
    recorded_by: str
    recorded_at: datetime


# ---------- Feedback ----------
class FeedbackCreateRequest(BaseModel):
    booking_id: UUID
    rating: int = Field(ge=1, le=5)
    portion_fit: PortionFit
    comment: str = Field(default="", max_length=500)


class FeedbackOut(BaseModel):
    id: UUID
    booking_id: UUID
    item_name: str
    user_name: str
    user_role: str
    rating: int
    portion_fit: PortionFit
    comment: str
    created_at: datetime


# ---------- Analytics ----------
class WasteTrendPoint(BaseModel):
    day: str
    date: date
    prepared: int
    wasted: int
