"""Patient appointment endpoints: book, list mine, cancel, reschedule.

Ownership rule: every query filters on user_id from the signed session — a patient
reaching for someone else's appointment id gets a 404 (existence is never leaked).
"""

import re
import uuid
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ASCENDING, ReturnDocument

from lib.dates import upcoming_sundays
from lib.db import db
from lib.deps import get_current_user
from lib.settings import get_settings
from models.appointments import GENDERS, Appointment, AppointmentCreate, RescheduleCreate

router = APIRouter(tags=["appointments"])

PHONE_RE = re.compile(r"^\d{10}$")
NAME_RE = re.compile(r"^[A-Za-z][A-Za-z\s.']*$")


async def _next_token(sunday_date: str) -> int:
    """Atomic per-Sunday token counter (counters doc _id = 'token:<date>')."""
    counter = await db.counters.find_one_and_update(
        {"_id": f"token:{sunday_date}"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(counter["seq"])


def _booking_id(sunday_date: str, token: int) -> str:
    return f"SUN-{sunday_date.replace('-', '')}-{token:03d}"


def _validate_booking(payload: AppointmentCreate, settings: dict) -> tuple[str, str]:
    full_name = " ".join(payload.full_name.strip().split())
    if len(full_name) < 2:
        raise HTTPException(status_code=400, detail="Please enter the patient's full name.")
    if not NAME_RE.match(full_name):
        raise HTTPException(
            status_code=400,
            detail="Patient name should contain only letters (no numbers).",
        )
    phone = re.sub(r"\D", "", payload.phone)
    if not PHONE_RE.match(phone):
        raise HTTPException(status_code=400, detail="Enter a valid 10-digit mobile number.")
    if payload.gender not in GENDERS:
        raise HTTPException(status_code=400, detail="Please select a gender.")
    if not settings["booking_enabled"]:
        raise HTTPException(status_code=400, detail="New bookings are temporarily closed. Please check back soon.")
    if payload.sunday_date not in upcoming_sundays(12):
        raise HTTPException(
            status_code=400,
            detail="Appointments are only available on upcoming Sundays — please pick one from the list.",
        )
    active = {d["name"] for d in settings["departments"] if d.get("active", True)}
    if payload.department not in active:
        raise HTTPException(status_code=400, detail="Please choose one of the available departments.")
    return full_name, phone


@router.post("/appointments", response_model=Appointment)
async def create_appointment(payload: AppointmentCreate, user: dict = Depends(get_current_user)):
    settings = await get_settings()
    full_name, phone = _validate_booking(payload, settings)
    token = await _next_token(payload.sunday_date)
    now = datetime.now(timezone.utc)
    doc = {
        "id": str(uuid.uuid4()),
        "booking_id": _booking_id(payload.sunday_date, token),
        "token_number": token,
        "user_id": user["id"],
        "full_name": full_name,
        "age": payload.age,
        "gender": payload.gender,
        "phone": phone,
        "email": str(payload.email).lower() if payload.email else user.get("email"),
        "address": payload.address.strip(),
        "sunday_date": payload.sunday_date,
        "department": payload.department,
        "symptoms": (payload.symptoms or "").strip() or None,
        "status": "confirmed",
        "created_at": now,
        "updated_at": now,
    }
    await db.appointments.insert_one(doc)
    return Appointment(**doc)


@router.get("/appointments/mine", response_model=List[Appointment])
async def my_appointments(user: dict = Depends(get_current_user)):
    docs = (
        await db.appointments.find({"user_id": user["id"]})
        .sort([("sunday_date", ASCENDING), ("token_number", ASCENDING)])
        .to_list(500)
    )
    return [Appointment(**doc) for doc in docs]


@router.patch("/appointments/{appointment_id}/cancel", response_model=Appointment)
async def cancel_appointment(appointment_id: str, user: dict = Depends(get_current_user)):
    doc = await db.appointments.find_one({"id": appointment_id, "user_id": user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    if doc["status"] != "confirmed":
        raise HTTPException(status_code=400, detail="Only confirmed appointments can be cancelled.")
    updated = await db.appointments.find_one_and_update(
        {"id": appointment_id},
        {"$set": {"status": "cancelled", "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    return Appointment(**updated)


@router.patch("/appointments/{appointment_id}/reschedule", response_model=Appointment)
async def reschedule_appointment(
    appointment_id: str, payload: RescheduleCreate, user: dict = Depends(get_current_user)
):
    doc = await db.appointments.find_one({"id": appointment_id, "user_id": user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    if doc["status"] != "confirmed":
        raise HTTPException(status_code=400, detail="Only confirmed appointments can be rescheduled.")
    settings = await get_settings()
    if not settings["booking_enabled"]:
        raise HTTPException(status_code=400, detail="Rescheduling is temporarily closed. Please check back soon.")
    if payload.sunday_date not in upcoming_sundays(12):
        raise HTTPException(
            status_code=400,
            detail="Appointments are only available on upcoming Sundays — please pick one from the list.",
        )
    token = await _next_token(payload.sunday_date)
    now = datetime.now(timezone.utc)
    updated = await db.appointments.find_one_and_update(
        {"id": appointment_id},
        {
            "$set": {
                "sunday_date": payload.sunday_date,
                "token_number": token,
                "booking_id": _booking_id(payload.sunday_date, token),
                "updated_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    return Appointment(**updated)