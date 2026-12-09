from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

NotificationType = Literal["reminder", "ready", "waste_impact", "feedback"]


class NotificationOut(BaseModel):
    id: UUID
    type: NotificationType
    title: str
    message: str
    is_read: bool
    sent_at: datetime
