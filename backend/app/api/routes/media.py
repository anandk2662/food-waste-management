from typing import Literal

from fastapi import APIRouter, Depends, File, Form, UploadFile

from core.dependencies import KITCHEN_ROLES, require_roles
from schemas.media import MediaStatusOut, MediaUploadOut
from services.media import get_cloudinary_status, upload_image_to_cloudinary

router = APIRouter(
    prefix="/api/v1/media",
    tags=["Media & Cloudinary"],
)


@router.get("/status", response_model=MediaStatusOut)
def media_status(_staff: dict = Depends(require_roles(*KITCHEN_ROLES))):
    return get_cloudinary_status()


@router.post("/upload", response_model=MediaUploadOut)
async def upload_media(
    file: UploadFile = File(...),
    category: Literal["dishes", "menus"] = Form(default="dishes"),
    _staff: dict = Depends(require_roles(*KITCHEN_ROLES)),
):
    return await upload_image_to_cloudinary(file=file, category=category)
