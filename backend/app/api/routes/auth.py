from fastapi import APIRouter, Depends, Request, Response, status

from core.config import settings
from core.dependencies import cookie_name_for, get_current_user
from core.rate_limit import check_rate_limit
from core.security import create_access_token
from schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    UserResponse,
)
from services.auth import authenticate_user, register_portal_user

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
)


def _serialize_user(user: dict) -> UserResponse:
    return UserResponse(
        id=user["id"],
        institutional_id=user["institutional_id"],
        name=user["name"],
        email=user["email"],
        role=user["role"],
        department=user.get("department", ""),
        portal_state=user.get("portal_state", "user"),
    )


def _set_auth_cookie(response: Response, user: dict) -> None:
    token = create_access_token(
        user_id=str(user["id"]),
        role=user["role"],
        portal_state=user["portal_state"],
    )
    response.set_cookie(
        key=cookie_name_for(user["portal_state"]),
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.resolved_cookie_samesite,
        max_age=settings.access_token_expiry_minutes * 60,
        path="/",
    )


@router.post("/login", response_model=LoginResponse)
def login(
    data: LoginRequest,
    request: Request,
    response: Response,
):
    check_rate_limit(request, "auth_login", settings.auth_rate_limit_per_minute)
    user = authenticate_user(
        identifier=data.identifier,
        password=data.password,
        portal_state=data.portal_state,
    )
    _set_auth_cookie(response, user)
    return LoginResponse(user=_serialize_user(user))


@router.post("/register", response_model=LoginResponse, status_code=status.HTTP_201_CREATED)
def register(
    data: RegisterRequest,
    request: Request,
    response: Response,
):
    check_rate_limit(request, "auth_register", settings.auth_rate_limit_per_minute)
    user = register_portal_user(data)
    _set_auth_cookie(response, user)
    return LoginResponse(user=_serialize_user(user))


@router.post("/logout")
def logout(
    response: Response,
    current_user: dict = Depends(get_current_user),
):
    response.delete_cookie(
        key=cookie_name_for(current_user["portal_state"]),
        path="/",
        secure=settings.cookie_secure,
        samesite=settings.resolved_cookie_samesite,
    )
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
def me(current_user: dict = Depends(get_current_user)):
    return _serialize_user(current_user)
