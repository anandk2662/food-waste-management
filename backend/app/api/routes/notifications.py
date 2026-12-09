from fastapi import APIRouter, Depends

from core.dependencies import require_roles
from schemas.notifications import NotificationOut
from services.notifications import list_user_notifications, mark_all_read

router = APIRouter(prefix="/api/v1/notifications", tags=["Notifications"])


@router.get("", response_model=list[NotificationOut])
def get_my_notifications(
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return list_user_notifications(str(current_user["id"]))


@router.patch("/read-all")
def mark_notifications_read(
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return mark_all_read(str(current_user["id"]))
