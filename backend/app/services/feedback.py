from repository.feedback import create_feedback, list_feedback


def submit_user_feedback(
    *,
    user_id: str,
    booking_id: str,
    rating: int,
    portion_fit: str,
    comment: str,
) -> dict:
    return create_feedback(
        user_id=user_id,
        booking_id=booking_id,
        rating=rating,
        portion_fit=portion_fit,
        comment=comment,
    )


def list_user_feedback(user_id: str) -> list[dict]:
    return list_feedback(user_id=user_id)


def list_all_feedback() -> list[dict]:
    return list_feedback()
