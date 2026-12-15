"""Camp settings models — mirrored by hand in frontend/src/lib/types.ts."""

from pydantic import BaseModel, Field

from models.base import ApiModel


class DepartmentItem(BaseModel):
    id: str
    name: str = Field(min_length=2, max_length=80)
    active: bool = True


class CampSettings(ApiModel):
    id: str = "camp"
    booking_enabled: bool = True
    departments: list[DepartmentItem] = Field(default_factory=list)
    camp_time: str = "8:00 AM - 2:00 PM"
    location: str = "Agrasen Hall, Ram Mandir, M.S. Road, Sabalgarh, Morena, Madhya Pradesh 476229"
    organization: str = "Agrawal Vikash Jankalyan Samiti"


class CampSettingsUpdate(BaseModel):
    booking_enabled: bool
    departments: list[DepartmentItem] = Field(default_factory=list)
    camp_time: str = Field(min_length=1, max_length=120)
    location: str = Field(min_length=1, max_length=300)


class CampInfo(ApiModel):
    """Public view of the camp — no auth required."""

    booking_enabled: bool
    departments: list[DepartmentItem]
    camp_time: str
    location: str
    organization: str
    next_sundays: list[str]
