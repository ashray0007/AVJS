"""Auth models — mirrored by hand in frontend/src/lib/types.ts."""

from datetime import datetime

from pydantic import BaseModel, Field

from models.base import ApiModel


class UserOut(ApiModel):
    id: str
    full_name: str
    phone: str | None = None
    email: str | None = None
    role: str = "patient"
    account_type: str = "phone"  # which identifier the account was registered with
    created_at: datetime


class RegisterCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=6, max_length=128)
    phone: str | None = None
    email: str | None = None


class LoginCreate(BaseModel):
    identifier: str  # 10-digit phone or email
    password: str


class AdminLoginCreate(BaseModel):
    email: str
    password: str


class OkOut(BaseModel):
    ok: bool = True
