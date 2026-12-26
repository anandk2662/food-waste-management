from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

MealPeriod = Literal["breakfast", "lunch", "snacks", "dinner"]
WindowStatus = Literal["open", "closing_soon", "closed"]
PortionOption = Literal["Half", "Regular", "Large"]


class MealItemOut(BaseModel):
    id: UUID
    menu_id: UUID
    name: str
    watermark: str
    subtitle: str
    description: str
    category: str
    artwork: str
    image_url: str = ""
    card_bg: str
    portions: list[str]
    unit: str
    price: float
    counter_price: float
    calories: int
    dietary_tag: str
    prep_tag: str
    preorder_quota: int | None = None
    remaining_preorder_quota: int
    orderable_in_advance: bool
    is_available: bool = True
    surplus_discount_pct: int = 0
    rating: float
    review_count: int
    waste_saved_pct: int
    meal_period: MealPeriod


class MealItemCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    watermark: str = Field(default="", max_length=40)
    subtitle: str = Field(default="Chef's Daily Special", max_length=150)
    description: str = Field(default="", max_length=1000)
    category: str = Field(default="Mains", max_length=60)
    artwork: str = Field(default="thali", max_length=40)
    image_url: str = Field(default="", max_length=1000)
    card_bg: str = Field(default="#C9D89D", max_length=20)
    portions: list[PortionOption] = Field(default_factory=lambda: ["Half", "Regular", "Large"], min_length=1)
    unit: str = Field(default="plate", min_length=1, max_length=30)
    price: float = Field(gt=0, le=10000)
    counter_price: float | None = Field(default=None, gt=0, le=10000)
    calories: int = Field(default=420, ge=0, le=5000)
    dietary_tag: str = Field(default="Veg", max_length=80)
    prep_tag: str = Field(default="Smart Pick", max_length=60)
    preorder_quota: int = Field(default=50, ge=0, le=10000)
    orderable_in_advance: bool = True
    is_available: bool = True
    surplus_discount_pct: int = Field(default=0, ge=0, le=80)
    waste_saved_pct: int = Field(default=92, ge=0, le=100)


class MealItemUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    watermark: str | None = Field(default=None, max_length=40)
    subtitle: str | None = Field(default=None, max_length=150)
    description: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, max_length=60)
    artwork: str | None = Field(default=None, max_length=40)
    image_url: str | None = Field(default=None, max_length=1000)
    card_bg: str | None = Field(default=None, max_length=20)
    portions: list[PortionOption] | None = Field(default=None, min_length=1)
    unit: str | None = Field(default=None, min_length=1, max_length=30)
    price: float | None = Field(default=None, gt=0, le=10000)
    counter_price: float | None = Field(default=None, gt=0, le=10000)
    calories: int | None = Field(default=None, ge=0, le=5000)
    dietary_tag: str | None = Field(default=None, max_length=80)
    prep_tag: str | None = Field(default=None, max_length=60)
    preorder_quota: int | None = Field(default=None, ge=0, le=10000)
    orderable_in_advance: bool | None = None
    is_available: bool | None = None
    surplus_discount_pct: int | None = Field(default=None, ge=0, le=80)
    waste_saved_pct: int | None = Field(default=None, ge=0, le=100)


class PickupSlotOut(BaseModel):
    id: UUID
    menu_id: UUID
    label: str
    window_start: datetime
    window_end: datetime
    counter: str
    capacity: int
    booked: int


class PickupSlotCreateRequest(BaseModel):
    start_time: str = Field(min_length=3, max_length=15)
    end_time: str = Field(min_length=3, max_length=15)
    counter: str = Field(default="Counter A", min_length=2, max_length=60)
    capacity: int = Field(default=60, ge=1, le=5000)
    label: str | None = Field(default=None, max_length=60)


class MenuCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    meal_type: MealPeriod
    # Defaults to tomorrow. Times accept "08:00", "8:00 AM" or "20:30".
    menu_date: date | None = None
    open_time: str = Field(min_length=3, max_length=10)
    close_time: str = Field(min_length=3, max_length=10)
    image_url: str = Field(default="", max_length=1000)
    copy_from_latest: bool = True


class MenuStatusRequest(BaseModel):
    status: Literal["open", "closed"]


class MenuUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=150)
    meal_type: MealPeriod | None = None
    menu_date: date | None = None
    open_time: str | None = Field(default=None, min_length=3, max_length=10)
    close_time: str | None = Field(default=None, min_length=3, max_length=10)
    image_url: str | None = Field(default=None, max_length=1000)
    status: Literal["open", "closed"] | None = None


class MenuSummaryOut(BaseModel):
    id: UUID
    menu_date: date
    meal_type: MealPeriod
    title: str
    image_url: str = ""
    pre_order_open_at: datetime
    pre_order_close_at: datetime
    window_status: WindowStatus
    cutoff_remaining: str
    items: list[MealItemOut]
    pickup_slots: list[PickupSlotOut]


ScheduleMode = Literal["week", "month", "custom"]


class MenuScheduleRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    meal_type: MealPeriod
    schedule_mode: ScheduleMode = "week"
    start_date: date | None = None
    days_count: int = Field(default=7, ge=1, le=31)
    # 0 = Monday ... 6 = Sunday
    weekdays: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6], min_length=1)
    open_time: str = Field(default="07:00 AM", min_length=3, max_length=10)
    close_time: str = Field(default="11:15 AM", min_length=3, max_length=10)
    image_url: str = Field(default="", max_length=1000)
    source_menu_id: UUID | None = None
    copy_from_latest: bool = True
    skip_existing: bool = True


class BulkMenuScheduleOut(BaseModel):
    created_count: int
    skipped_dates: list[date]
    menus: list[MenuSummaryOut]
