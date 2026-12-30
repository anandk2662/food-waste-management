from contextlib import asynccontextmanager
import asyncio
import logging
import threading

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.routes import (
    analytics,
    auth,
    bookings,
    feedback,
    kitchen,
    media,
    menu,
    notifications,
    operations,
    payments,
    users,
    ws,
)
from core.config import settings
from db.connection import ensure_schema, pool, warm_pool
from services.events import event_hub

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    event_hub.set_loop(asyncio.get_running_loop())
    pool.open()
    try:
        ensure_schema()
    except Exception as exc:  # pragma: no cover - defensive startup guard
        logger.warning("Could not verify schema migrations on startup: %s", exc)
    threading.Thread(target=warm_pool, daemon=True).start()
    yield
    pool.close()


app = FastAPI(
    title="Demand-Aware Food Service & Waste Management API",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(self), geolocation=(), microphone=()")
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled server exception: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


app.include_router(auth.router)
app.include_router(menu.router)
app.include_router(bookings.router)
app.include_router(payments.router)
app.include_router(users.router)
app.include_router(kitchen.router)
app.include_router(operations.router)
app.include_router(feedback.router)
app.include_router(notifications.router)
app.include_router(analytics.router)
app.include_router(media.router)
app.include_router(ws.router)


@app.get("/health")
@app.get("/api/v1/health")
def status():
    return {"status": "ok"}


@app.get("/health/db")
def database_health():
    with pool.connection() as conn:
        result = conn.execute("SELECT 1 AS ok, current_database() AS name").fetchone()
    return {
        "database": result,
        "pooled": "-pooler" in settings.database_url,
        "branch": settings.neon_branch or None,
        "payment_mode": settings.payment_mode,
        "razorpay_configured": settings.razorpay_configured,
    }
