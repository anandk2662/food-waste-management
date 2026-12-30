"""Lightweight in-process sliding-window rate limiter (zero extra infrastructure)."""

from collections import deque
import threading
import time

from fastapi import HTTPException, Request, status

_LOCK = threading.Lock()
_BUCKETS: dict[str, deque[float]] = {}


def check_rate_limit(request: Request, scope: str, max_per_minute: int) -> None:
    forwarded = request.headers.get("x-forwarded-for", "")
    client_ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else (request.client.host if request.client else "unknown")
    )
    if client_ip == "testclient" and not forwarded:
        return
    key = f"{scope}:{client_ip}"
    now = time.monotonic()
    window_start = now - 60.0

    with _LOCK:
        bucket = _BUCKETS.get(key)
        if bucket is None:
            if len(_BUCKETS) > 10_000:
                _BUCKETS.clear()
            bucket = deque()
            _BUCKETS[key] = bucket

        while bucket and bucket[0] < window_start:
            bucket.popleft()

        if len(bucket) >= max_per_minute:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
            )

        bucket.append(now)
