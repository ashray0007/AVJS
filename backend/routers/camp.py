"""Public camp info: timings, location, active departments, upcoming Sundays."""

from fastapi import APIRouter

from lib.dates import upcoming_sundays
from lib.settings import get_settings
from models.camp import CampInfo

router = APIRouter(tags=["camp"])


@router.get("/camp", response_model=CampInfo)
async def get_camp_info():
    settings = await get_settings()
    return CampInfo(
        booking_enabled=settings["booking_enabled"],
        departments=[d for d in settings["departments"] if d.get("active", True)],
        camp_time=settings["camp_time"],
        location=settings["location"],
        organization=settings["organization"],
        next_sundays=upcoming_sundays(12),
    )
