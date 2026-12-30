from datetime import date

from fastapi import APIRouter, Depends, Query

from core.dependencies import STAFF_ROLES, require_roles
from repository.analytics import get_revenue_report_raw
from schemas.analytics import (
    AnalyticsDemandOut,
    AnalyticsOperationsOut,
    AnalyticsSummaryOut,
    AnalyticsWasteOut,
)
from services.analytics import (
    get_analytics_demand,
    get_analytics_operations,
    get_analytics_summary,
    get_analytics_waste,
)

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.get("/summary", response_model=AnalyticsSummaryOut)
def analytics_summary(_staff: dict = Depends(require_roles(*STAFF_ROLES))):
    return get_analytics_summary()


@router.get("/waste", response_model=AnalyticsWasteOut)
def analytics_waste(
    days: int = Query(default=7, ge=1, le=60),
    _staff: dict = Depends(require_roles(*STAFF_ROLES)),
):
    return get_analytics_waste(days)


@router.get("/demand", response_model=AnalyticsDemandOut)
def analytics_demand(_staff: dict = Depends(require_roles(*STAFF_ROLES))):
    return get_analytics_demand()


@router.get("/operations", response_model=AnalyticsOperationsOut)
def analytics_operations(_staff: dict = Depends(require_roles(*STAFF_ROLES))):
    return get_analytics_operations()


@router.get("/revenue")
def analytics_revenue(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    _admin: dict = Depends(require_roles("admin")),
):
    return get_revenue_report_raw(start_date=start_date, end_date=end_date)
