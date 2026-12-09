from datetime import date

from pydantic import BaseModel


class AnalyticsSummaryOut(BaseModel):
    total_bookings: int
    collected_bookings: int
    cancelled_bookings: int
    no_show_bookings: int
    active_bookings: int
    total_planned: int
    total_prepared: int
    total_served_preorder: int
    total_served_counter: int
    total_wasted: int
    total_redistributed: int


class WasteByReasonItem(BaseModel):
    reason: str
    quantity: int


class WasteByMealItem(BaseModel):
    meal_period: str
    quantity: int


class WasteByDishItem(BaseModel):
    item_name: str
    quantity: int
    unit: str


class WasteTrendItem(BaseModel):
    day: str
    date: date
    prepared: int
    wasted: int


class AnalyticsWasteOut(BaseModel):
    total_wasted: int
    by_reason: list[WasteByReasonItem]
    by_meal: list[WasteByMealItem]
    by_item: list[WasteByDishItem]
    trend: list[WasteTrendItem]


class AnalyticsDemandOut(BaseModel):
    preorder_units: int
    counter_units: int
    total_demand_units: int
    preorder_share_pct: float
    counter_share_pct: float
    total_bookings: int
    no_show_count: int
    no_show_rate_pct: float


class AnalyticsOperationsOut(BaseModel):
    preordered_units: int
    collected_units: int
    collection_rate_pct: float
    prepared_units: int
    served_units: int
    prepared_vs_served_pct: float
    wasted_units: int
    redistributed_units: int
    served_vs_wasted_pct: float
