from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import (
    analytics,
    auth,
    bookings,
    feedback,
    kitchen,
    menu,
    notifications,
    operations,
    users,
)
from core.config import settings
from db.connection import pool


@asynccontextmanager
async def lifespan(_app: FastAPI):
    pool.open()
    yield
    pool.close()


app = FastAPI(
    title="Demand-Aware Food Service & Waste Management API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(menu.router)
app.include_router(bookings.router)
app.include_router(users.router)
app.include_router(kitchen.router)
app.include_router(operations.router)
app.include_router(feedback.router)
app.include_router(notifications.router)
app.include_router(analytics.router)


@app.get("/health")
def status():
    return {"status": "ok"}


@app.get("/health/db")
def database_health():
    with pool.connection() as conn:
        result = conn.execute("SELECT 1").fetchone()
    return {"database": result}
