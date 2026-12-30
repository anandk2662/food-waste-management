"""Authenticated WebSocket endpoint for real-time campus canteen updates."""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import jwt

from core.dependencies import STAFF_COOKIE, USER_COOKIE
from core.security import decode_access_token
from services.events import event_hub

router = APIRouter(tags=["Realtime"])


def _extract_ws_user(ws: WebSocket) -> tuple[str, str] | None:
    portal = (ws.query_params.get("portal") or "").lower()
    user_token = ws.cookies.get(USER_COOKIE)
    staff_token = ws.cookies.get(STAFF_COOKIE)
    query_token = ws.query_params.get("token")

    if portal == "staff":
        raw = staff_token or query_token
    elif portal == "user":
        raw = user_token or query_token
    else:
        raw = staff_token or user_token or query_token

    if not raw:
        return None

    try:
        payload = decode_access_token(raw)
    except jwt.PyJWTError:
        return None

    user_id = str(payload.get("sub") or "")
    role = str(payload.get("role") or "")
    if not user_id or not role:
        return None
    return user_id, role


@router.websocket("/api/v1/ws/updates")
async def ws_updates(websocket: WebSocket):
    auth = _extract_ws_user(websocket)
    if not auth:
        await websocket.close(code=4401)
        return

    user_id, role = auth
    await event_hub.connect(websocket, role=role, user_id=user_id)
    try:
        while True:
            # Keep connection alive; ignore client payloads
            await websocket.receive_text()
    except WebSocketDisconnect:
        event_hub.disconnect(websocket)
    except Exception:
        event_hub.disconnect(websocket)
