from fastapi import HTTPException, status

from core.dependencies import invalidate_user_cache
from core.security import hash_password, verify_password
from repository.user import (
    create_user_record,
    get_user_by_identifier,
    list_users_raw,
    update_user_status_raw,
)
from schemas.auth import (
    AdminCreateUserRequest,
    PortalState,
    RegisterRequest,
)

PORTAL_ALLOWED_ROLES: dict[PortalState, set[str]] = {
    "user": {"student", "faculty"},
    "kitchen": {"kitchen", "admin"},
    "counter": {"counter", "kitchen", "admin"},
    "admin": {"admin"},
}


def authenticate_user(
    identifier: str,
    password: str,
    portal_state: PortalState = "user",
) -> dict:
    user = get_user_by_identifier(identifier)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    allowed_roles = PORTAL_ALLOWED_ROLES.get(portal_state, set())
    if user["role"] not in allowed_roles:
        portal_hint = (
            "student/faculty portal"
            if user["role"] in ("student", "faculty")
            else "kitchen operations portal"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{user['role']}' cannot sign in as '{portal_state}'. Use the {portal_hint}.",
        )

    return {
        **user,
        "portal_state": portal_state,
    }


def register_portal_user(data: RegisterRequest) -> dict:
    pw_hash = hash_password(data.password)
    created = create_user_record(
        institutional_id=data.institutional_id,
        name=data.name,
        email=data.email,
        password_hash=pw_hash,
        role=data.role,
        department=data.department,
    )
    return {
        **created,
        "portal_state": "user",
    }


def admin_create_user(data: AdminCreateUserRequest) -> dict:
    pw_hash = hash_password(data.password)
    return create_user_record(
        institutional_id=data.institutional_id,
        name=data.name,
        email=data.email,
        password_hash=pw_hash,
        role=data.role,
        department=data.department,
    )


def admin_list_users(
    role_filter: str | None = None,
    search: str | None = None,
) -> list[dict]:
    return list_users_raw(role_filter=role_filter, search=search)


def admin_set_user_status(
    target_user_id: str,
    is_active: bool,
    actor_user_id: str,
) -> dict:
    if str(target_user_id) == str(actor_user_id) and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own admin account",
        )

    updated = update_user_status_raw(target_user_id, is_active)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    invalidate_user_cache(target_user_id)
    return updated
