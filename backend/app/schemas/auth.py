from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

PortalState = Literal["user", "kitchen", "counter", "admin"]
UserPortalRole = Literal["student", "faculty"]
AllAccountRole = Literal["student", "faculty", "kitchen", "counter", "admin"]


def _validate_email(value: str) -> str:
    cleaned = value.strip().lower()
    if "@" not in cleaned or "." not in cleaned.split("@", 1)[-1]:
        raise ValueError("Please enter a valid email address")
    return cleaned


class LoginRequest(BaseModel):
    identifier: str
    password: str
    portal_state: PortalState = "user"


class RegisterRequest(BaseModel):
    institutional_id: str = Field(min_length=3, max_length=64)
    name: str = Field(min_length=2, max_length=150)
    email: str
    password: str = Field(min_length=6, max_length=128)
    role: UserPortalRole = "student"
    department: str = Field(default="", max_length=120)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class AdminCreateUserRequest(BaseModel):
    institutional_id: str = Field(min_length=3, max_length=64)
    name: str = Field(min_length=2, max_length=150)
    email: str
    password: str = Field(min_length=6, max_length=128)
    role: AllAccountRole
    department: str = Field(default="", max_length=120)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class AdminUserStatusRequest(BaseModel):
    is_active: bool


class UserResponse(BaseModel):
    id: UUID
    institutional_id: str
    name: str
    email: str
    role: str
    department: str = ""
    portal_state: PortalState = "user"


class LoginResponse(BaseModel):
    user: UserResponse


class AdminUserOut(BaseModel):
    id: UUID
    institutional_id: str
    name: str
    email: str
    role: AllAccountRole
    department: str
    is_active: bool
    created_at: datetime
