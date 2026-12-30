"""Server-only Razorpay Standard Checkout REST client & signature helpers.

Uses httpx (already installed) so no extra gateway SDK dependency is needed.
Never expose RAZORPAY_KEY_SECRET or RAZORPAY_WEBHOOK_SECRET to clients or logs.
"""

import hashlib
import hmac
from typing import Any

from fastapi import HTTPException, status
import httpx

from core.config import settings

RAZORPAY_API_BASE = "https://api.razorpay.com/v1"


def verify_payment_signature(
    *,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    key_secret: str | None = None,
) -> bool:
    secret = (key_secret if key_secret is not None else settings.razorpay_key_secret).strip()
    if not secret or not razorpay_order_id or not razorpay_payment_id or not razorpay_signature:
        return False
    message = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, razorpay_signature.strip())


def verify_webhook_signature(
    *,
    raw_body: bytes,
    signature_header: str,
    webhook_secret: str | None = None,
) -> bool:
    secret = (
        webhook_secret if webhook_secret is not None else settings.razorpay_webhook_secret
    ).strip()
    if not secret or not raw_body or not signature_header:
        return False
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def _require_credentials() -> tuple[str, str]:
    key_id = settings.razorpay_key_id.strip()
    key_secret = settings.razorpay_key_secret.strip()
    if not key_id or not key_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Razorpay is not configured yet. Set RAZORPAY_KEY_ID and "
                "RAZORPAY_KEY_SECRET in backend/app/.env (Test Mode)."
            ),
        )
    return key_id, key_secret


def create_gateway_order(
    *,
    amount_paise: int,
    currency: str,
    receipt: str,
    notes: dict[str, Any] | None = None,
) -> dict[str, Any]:
    key_id, key_secret = _require_credentials()
    payload = {
        "amount": int(amount_paise),
        "currency": currency,
        "receipt": receipt[:40],
        "notes": notes or {},
    }
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                f"{RAZORPAY_API_BASE}/orders",
                auth=(key_id, key_secret),
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach Razorpay order API.",
        ) from exc

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Razorpay order creation failed ({resp.status_code}).",
        )
    return resp.json()


def fetch_gateway_payment(razorpay_payment_id: str) -> dict[str, Any]:
    key_id, key_secret = _require_credentials()
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.get(
                f"{RAZORPAY_API_BASE}/payments/{razorpay_payment_id}",
                auth=(key_id, key_secret),
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to verify payment status with Razorpay.",
        ) from exc

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Razorpay payment lookup failed ({resp.status_code}).",
        )
    return resp.json()


def create_gateway_refund(
    *,
    razorpay_payment_id: str,
    amount_paise: int,
    notes: dict[str, Any] | None = None,
) -> dict[str, Any]:
    key_id, key_secret = _require_credentials()
    payload = {
        "amount": int(amount_paise),
        "notes": notes or {},
    }
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                f"{RAZORPAY_API_BASE}/payments/{razorpay_payment_id}/refund",
                auth=(key_id, key_secret),
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach Razorpay refund API.",
        ) from exc

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Razorpay refund failed ({resp.status_code}).",
        )
    return resp.json()
