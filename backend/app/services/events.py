"""In-process WebSocket event hub for lightweight real-time notifications.

PostgreSQL remains the single source of truth: events tell connected clients
to refetch authoritative state instead of replacing database reads.
"""

import asyncio
import json
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class EventHub:
    def __init__(self) -> None:
        self._connections: list[tuple[WebSocket, str, str]] = []  # (ws, role, user_id)
        self._loop: asyncio.AbstractEventLoop | None = None

    def set_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, ws: WebSocket, *, role: str, user_id: str) -> None:
        await ws.accept()
        self._connections.append((ws, role, user_id))
        if self._loop is None:
            try:
                self._loop = asyncio.get_running_loop()
            except RuntimeError:
                pass

    def disconnect(self, ws: WebSocket) -> None:
        self._connections = [c for c in self._connections if c[0] is not ws]

    async def _broadcast_async(
        self,
        event: str,
        data: dict[str, Any] | None = None,
        *,
        staff_only: bool = False,
        target_user_id: str | None = None,
    ) -> None:
        if not self._connections:
            return
        message = json.dumps({"event": event, "data": data or {}})
        stale: list[WebSocket] = []
        for ws, role, uid in list(self._connections):
            if staff_only and role not in ("kitchen", "counter", "admin"):
                continue
            if target_user_id and role not in ("kitchen", "counter", "admin") and uid != target_user_id:
                continue
            try:
                await ws.send_text(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(ws)

    def publish(
        self,
        event: str,
        data: dict[str, Any] | None = None,
        *,
        staff_only: bool = False,
        target_user_id: str | None = None,
    ) -> None:
        """Thread-safe fire-and-forget publisher usable from sync FastAPI routes."""
        if not self._connections or self._loop is None or self._loop.is_closed():
            return
        try:
            asyncio.run_coroutine_threadsafe(
                self._broadcast_async(
                    event,
                    data,
                    staff_only=staff_only,
                    target_user_id=target_user_id,
                ),
                self._loop,
            )
        except Exception as exc:  # pragma: no cover - defensive event dispatch
            logger.debug("WebSocket event skipped (%s): %s", event, exc)


event_hub = EventHub()
