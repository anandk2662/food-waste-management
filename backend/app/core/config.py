from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
ROOT_DIR = Path(__file__).resolve().parents[3]
_ENV_FILES = tuple(
    str(path)
    for path in (ENV_PATH, ROOT_DIR / ".env", ROOT_DIR / ".env.local")
    if path.exists()
)


class Settings(BaseSettings):
    database_url: str
    database_url_unpooled: str = ""
    neon_branch: str = ""
    neon_branch_id: str = ""
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_token_expiry_minutes: int = Field(default=4320)
    cors_origins: str = (
        "http://localhost:3000,http://localhost:3001,"
        "http://127.0.0.1:3000,http://127.0.0.1:3001"
    )
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] | None = None

    # Cloudinary media upload credentials (set either individual vars or CLOUDINARY_URL)
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""
    cloudinary_url: str = ""
    cloudinary_folder: str = "verdant-canteen"

    # Razorpay payment gateway (starts in Test Mode; switch credentials for owner live account)
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""
    payment_mode: Literal["test", "live"] = "test"

    # Configurable canteen policies (pending owner approval)
    cancellation_window_minutes: int = Field(default=60, ge=0, le=1440)
    pickup_grace_minutes: int = Field(default=30, ge=0, le=360)
    online_preorder_discount_pct: int = Field(default=0, ge=0, le=50)
    max_active_portions_per_meal: int = Field(default=6, ge=1, le=25)
    auto_refund_on_cancel: bool = False

    # Lightweight per-IP rate limits (requests per minute)
    auth_rate_limit_per_minute: int = Field(default=30, ge=5, le=300)
    qr_rate_limit_per_minute: int = Field(default=120, ge=10, le=600)

    model_config = SettingsConfigDict(
        env_file=_ENV_FILES if _ENV_FILES else ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def migration_database_url(self) -> str:
        """Prefer unpooled direct Neon connection for DDL migrations and seeding."""
        return self.database_url_unpooled.strip() or self.database_url

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def resolved_cookie_samesite(self) -> Literal["lax", "strict", "none"]:
        if self.cookie_samesite is not None:
            return self.cookie_samesite
        return "none" if self.cookie_secure else "lax"

    @property
    def razorpay_configured(self) -> bool:
        return bool(self.razorpay_key_id.strip() and self.razorpay_key_secret.strip())

    @property
    def cloudinary_credentials(self) -> tuple[str, str, str] | None:
        if (
            self.cloudinary_cloud_name.strip()
            and self.cloudinary_api_key.strip()
            and self.cloudinary_api_secret.strip()
        ):
            return (
                self.cloudinary_cloud_name.strip(),
                self.cloudinary_api_key.strip(),
                self.cloudinary_api_secret.strip(),
            )
        raw_url = self.cloudinary_url.strip()
        if raw_url.startswith("cloudinary://"):
            parsed = urlparse(raw_url)
            if parsed.hostname and parsed.username and parsed.password:
                return (parsed.hostname, parsed.username, parsed.password)
        return None


settings = Settings()
