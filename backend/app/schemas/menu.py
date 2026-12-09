from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

MealPeriod = Literal["breakfast", "lunch", "snacks", "dinner"]
WindowStatus = Literal["open", "closing_soon", "closed"]


class MealItemOut(BaseModel):
    id: UUID
    menu_id: UUID
    name: str
    watermark: str
    subtitle: str
    description: str
    category: str
    artwork: str
    card_bg: str
    portions: list[str]
    unit: str
    price: float
    counter_price: float
    calories: int
    dietary_tag: str
    prep_tag: str
    remaining_preorder_quota: int
    orderable_in_advance: bool
    rating: float
    review_count: int
    waste_saved_pct: int
    meal_period: MealPeriod


class PickupSlotOut(BaseModel):
    id: UUID
    menu_id: UUID
    label: str
    window_start: datetime
    window_end: datetime
    counter: str
    capacity: int
    booked: int


class MenuCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    meal_type: MealPeriod
    # Defaults to tomorrow. Times accept "08:00", "8:00 AM" or "20:30".
    menu_date: date | None = None
    open_time: str = Field(min_length=3, max_length=10)
    close_time: str = Field(min_length=3, max_length=10)


class MenuStatusRequest(BaseModel):
    status: Literal["open", "closed"]


class MenuUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=150)
    open_time: str | None = Field(default=None, min_length=3, max_length=10)
    close_time: str | None = Field(default=None, min_length=3, max_length=10)
    status: Literal["open", "closed"] | None = None


class MenuSummaryOut(BaseModel):
    id: UUID
    menu_date: date
    meal_type: MealPeriod
    title: str
    pre_order_open_at: datetime
    pre_order_close_at: datetime
    window_status: WindowStatus
    cutoff_remaining: str
    items: list[MealItemOut]
    pickup_slots: list[PickupSlotOut]
