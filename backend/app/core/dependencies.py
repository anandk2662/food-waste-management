import threading
import time
from typing import Callable

from fastapi import Depends, HTTPException, Request, status
import jwt

from core.security import decode_access_token
from repository.user import get_user_by_id


USER_COOKIE = "access_token"
STAFF_COOKIE = "staff_access_token"

STAFF_ROLES = ("kitchen", "counter", "admin")
KITCHEN_ROLES = ("kitchen", "admin")

_USER_CACHE_TTL_SECONDS = 30.0
_USER_CACHE_LOCK = threading.Lock()
_USER_CACHE: dict[str, tuple[float, dict]] = {}


def invalidate_user_cache(user_id: str | None = None) -> None:
    with _USER_CACHE_LOCK:
        if user_id is None:
            _USER_CACHE.clear()
        else:
            _USER_CACHE.pop(str(user_id), None)


def _get_cached_user(user_id: str) -> dict | None:
    key = str(user_id)
    now = time.monotonic()
    with _USER_CACHE_LOCK:
        entry = _USER_CACHE.get(key)
        if entry and entry[0] > now:
            return dict(entry[1])

    user = get_user_by_id(key)
    if user:
        with _USER_CACHE_LOCK:
            if len(_USER_CACHE) > 1000:
                _USER_CACHE.clear()
            _USER_CACHE[key] = (now + _USER_CACHE_TTL_SECONDS, dict(user))
    return user


def cookie_name_for(portal_state: str) -> str:
    """Student/faculty and staff sessions use separate cookies so both portals
    can stay signed in side by side in one browser on localhost."""
    return USER_COOKIE if portal_state == "user" else STAFF_COOKIE


def _extract_token(request: Request) -> str | None:
    # Each frontend sends X-Portal so the right session is used when both exist.
    portal = request.headers.get("X-Portal", "").lower()
    user_token = request.cookies.get(USER_COOKIE)
    staff_token = request.cookies.get(STAFF_COOKIE)
    if portal == "staff":
        cookie_token = staff_token
    elif portal == "user":
        cookie_token = user_token
    else:
        cookie_token = user_token or staff_token
    if cookie_token:
        return cookie_token

    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header.removeprefix("Bearer ").strip()

    return None


def get_current_user(request: Request) -> dict:
    token = _extract_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    try:
        payload = decode_access_token(token)
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )

    user = _get_cached_user(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    return {
        **user,
        "portal_state": payload.get("portal_state")
        or ("user" if user["role"] in ("student", "faculty") else user["role"]),
    }


def require_roles(*allowed_roles: str) -> Callable[[dict], dict]:
    def _checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this resource",
            )
        return current_user

    return _checker
