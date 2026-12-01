from fastapi import HTTPException, status
import psycopg.errors

from db.connection import get_connection, get_transaction

FEEDBACK_SELECT = """
    SELECT
        f.id,
        f.booking_id,
        mi.name AS item_name,
        u.name AS user_name,
        u.role AS user_role,
        f.rating,
        f.portion_fit,
        f.comment,
        f.created_at
    FROM feedback f
    JOIN meal_items mi ON mi.id = f.meal_item_id
    JOIN users u ON u.id = f.user_id
"""


def create_feedback(
    *, user_id: str, booking_id: str, rating: int, portion_fit: str, comment: str
) -> dict:
    try:
        with get_transaction() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT user_id, meal_item_id, status FROM bookings WHERE id = %s;",
                    (booking_id,),
                )
                booking = cur.fetchone()
                if not booking:
                    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
                if str(booking["user_id"]) != str(user_id):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="You can only review your own bookings",
                    )
                if booking["status"] != "collected":
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Feedback can be given once the meal is collected",
                    )

                cur.execute(
                    """
                    INSERT INTO feedback (booking_id, user_id, meal_item_id, rating, portion_fit, comment)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING id;
                    """,
                    (booking_id, user_id, booking["meal_item_id"], rating, portion_fit, comment.strip()),
                )
                new_id = cur.fetchone()["id"]

                # Keep the dish's displayed rating in step with real reviews.
                cur.execute(
                    """
                    UPDATE meal_items
                    SET rating = ROUND((rating * review_count + %s) / (review_count + 1), 2),
                        review_count = review_count + 1,
                        updated_at = NOW()
                    WHERE id = %s;
                    """,
                    (rating, booking["meal_item_id"]),
                )
                cur.execute(f"{FEEDBACK_SELECT} WHERE f.id = %s;", (new_id,))
                return cur.fetchone()
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Feedback was already submitted for this booking",
        ) from exc


def list_feedback(*, user_id: str | None = None, limit: int = 100) -> list[dict]:
    where = "WHERE f.user_id = %s" if user_id else ""
    params: list = [user_id] if user_id else []
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"{FEEDBACK_SELECT} {where} ORDER BY f.created_at DESC LIMIT %s;",
                (*params, limit),
            )
            return cur.fetchall()
