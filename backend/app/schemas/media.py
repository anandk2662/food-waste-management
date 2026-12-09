from pydantic import BaseModel


class MediaUploadOut(BaseModel):
    url: str
    public_id: str
    width: int | None = None
    height: int | None = None


class MediaStatusOut(BaseModel):
    configured: bool
    cloud_name: str = ""
