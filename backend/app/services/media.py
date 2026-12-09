import hashlib
import time

from fastapi import HTTPException, UploadFile, status
import httpx

from core.config import settings

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


def get_cloudinary_status() -> dict:
    creds = settings.cloudinary_credentials
    if not creds:
        return {"configured": False, "cloud_name": ""}
    return {"configured": True, "cloud_name": creds[0]}


def _sign_cloudinary_params(params: dict[str, str], api_secret: str) -> str:
    serialized = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1(f"{serialized}{api_secret}".encode("utf-8")).hexdigest()


async def upload_image_to_cloudinary(
    file: UploadFile,
    category: str = "dishes",
) -> dict:
    creds = settings.cloudinary_credentials
    if not creds:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, "
                "CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to backend .env "
                "(or paste a hosted image URL directly)."
            ),
        )

    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Upload PNG, JPG, WEBP, GIF, or AVIF.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image must be 5 MB or smaller.",
        )

    cloud_name, api_key, api_secret = creds
    safe_sub = "menus" if category == "menus" else "dishes"
    folder = f"{settings.cloudinary_folder.strip().strip('/')}/{safe_sub}"
    timestamp = str(int(time.time()))

    sign_params = {
        "folder": folder,
        "timestamp": timestamp,
    }
    signature = _sign_cloudinary_params(sign_params, api_secret)

    upload_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                upload_url,
                data={
                    "api_key": api_key,
                    "timestamp": timestamp,
                    "folder": folder,
                    "signature": signature,
                },
                files={
                    "file": (
                        file.filename or "upload.jpg",
                        raw_bytes,
                        content_type,
                    )
                },
            )
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not reach Cloudinary: {exc}",
        ) from exc

    payload = res.json() if res.content else {}
    if res.status_code >= 400:
        err_msg = payload.get("error", {}).get("message") or "Cloudinary upload failed"
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=err_msg,
        )

    return {
        "url": payload.get("secure_url") or payload.get("url", ""),
        "public_id": payload.get("public_id", ""),
        "width": payload.get("width"),
        "height": payload.get("height"),
    }
