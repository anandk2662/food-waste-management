from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from core.dependencies import require_roles
from schemas.auth import (
    AdminCreateUserRequest,
    AdminUserOut,
    AdminUserStatusRequest,
    AllAccountRole,
)
from db.connection import get_connection
from services.auth import (
    admin_create_user,
    admin_list_users,
    admin_set_user_status,
)

router = APIRouter(
    prefix="/api/v1/admin/users",
    tags=["Admin Users & Staff"],
)


@router.get("", response_model=list[AdminUserOut])
def list_users_and_staff(
    role: AllAccountRole | None = Query(default=None),
    search: str | None = Query(default=None),
    _admin: dict = Depends(require_roles("admin")),
):
    return admin_list_users(role_filter=role, search=search)


@router.post("", response_model=AdminUserOut, status_code=status.HTTP_201_CREATED)
def create_user_or_staff(
    data: AdminCreateUserRequest,
    _admin: dict = Depends(require_roles("admin")),
):
    return admin_create_user(data)


@router.patch("/{user_id}/status", response_model=AdminUserOut)
def update_user_status(
    user_id: UUID,
    data: AdminUserStatusRequest,
    admin: dict = Depends(require_roles("admin")),
):
    return admin_set_user_status(
        target_user_id=str(user_id),
        is_active=data.is_active,
        actor_user_id=str(admin["id"]),
    )


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    _admin: dict = Depends(require_roles("admin")),
):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT a.id, a.actor_role, COALESCE(u.name, 'System') AS actor_name,
                       a.action, a.entity_type, a.entity_id, a.details, a.created_at
                FROM audit_logs a
                LEFT JOIN users u ON u.id = a.actor_id
                ORDER BY a.created_at DESC
                LIMIT %s;
                """,
                (limit,),
            )
            return cur.fetchall()
