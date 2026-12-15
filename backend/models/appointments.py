"""Appointment models — mirrored by hand in frontend/src/lib/types.ts."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, EmailStr, Field

from models.base import ApiModel

GENDERS = ("male", "female", "other")
STATUSES = ("confirmed", "completed", "cancelled")


class Appointment(ApiModel):
    id: str
    booking_id: str
    token_number: int
    user_id: str
    full_name: str
    age: int
    gender: str
    phone: str
    email: str | None = None
    address: str
    sunday_date: str  # YYYY-MM-DD, always an upcoming Sunday
    department: str
    symptoms: str | None = None
    status: str = "confirmed"
    created_at: datetime
    updated_at: datetime


class AppointmentCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    age: int = Field(ge=1, le=120)
    gender: str
    phone: str
    email: EmailStr | None = None
    address: str = Field(min_length=5, max_length=500)
    sunday_date: str
    department: str
    symptoms: str | None = Field(default=None, max_length=1000)


class RescheduleCreate(BaseModel):
    sunday_date: str


class StatusUpdate(BaseModel):
    status: Literal["confirmed", "completed", "cancelled"]


class OverviewStats(ApiModel):
    total_patients: int
    upcoming_bookings: int
    completed_checkups: int
    cancelled_bookings: int
    next_sunday: str | None = None
    next_sunday_count: int = 0


class SundayList(BaseModel):
    sundays: List[str]

