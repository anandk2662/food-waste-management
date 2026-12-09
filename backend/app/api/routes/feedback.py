from fastapi import APIRouter, Depends, status

from core.dependencies import STAFF_ROLES, require_roles
from schemas.kitchen import FeedbackCreateRequest, FeedbackOut
from services.feedback import (
    list_all_feedback,
    list_user_feedback,
    submit_user_feedback,
)

router = APIRouter(prefix="/api/v1/feedback", tags=["Feedback"])


@router.post("", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    data: FeedbackCreateRequest,
    current_user: dict = Depends(require_roles("student", "faculty")),
):
    return submit_user_feedback(
        user_id=str(current_user["id"]),
        booking_id=str(data.booking_id),
        rating=data.rating,
        portion_fit=data.portion_fit,
        comment=data.comment,
    )


@router.get("/mine", response_model=list[FeedbackOut])
def my_feedback(current_user: dict = Depends(require_roles("student", "faculty"))):
    return list_user_feedback(str(current_user["id"]))


@router.get("", response_model=list[FeedbackOut])
def all_feedback(_staff: dict = Depends(require_roles(*STAFF_ROLES))):
    return list_all_feedback()
