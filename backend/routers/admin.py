"""Admin endpoints: overview stats, registration table with filters, status updates,
deletes, CSV export, and camp settings. Every route requires role=admin (re-read
from Mongo on each request — never trusted from the client)."""

import csv
import io
import re
import uuid
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pymongo import ASCENDING, ReturnDocument

from lib.dates import today_iso, upcoming_sundays
from lib.db import db
from lib.deps import require_admin
from lib.settings import get_settings
from models.appointments import Appointment, OverviewStats, StatusUpdate, SundayList
from models.camp import CampSettings, CampSettingsUpdate

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

CSV_COLUMNS = [
    ("token_number", "Token #"),
    ("booking_id", "Booking ID"),
    ("sunday_date", "Sunday Date"),
    ("full_name", "Full Name"),
    ("age", "Age"),
    ("gender", "Gender"),
    ("phone", "Phone"),
    ("email", "Email"),
    ("address", "Address"),
    ("department", "Department"),
    ("symptoms", "Symptoms"),
    ("status", "Status"),
    ("created_at", "Registered On"),
]


def _filters(search: str | None, sunday_date: str | None, department: str | None, status: str | None) -> dict:
    query: dict = {}
    if search and search.strip():
        rx = {"$regex": re.escape(search.strip()), "$options": "i"}
        query["$or"] = [{"full_name": rx}, {"phone": rx}, {"booking_id": rx}]
    if sunday_date:
        query["sunday_date"] = sunday_date
    if department:
        query["department"] = department
    if status:
        query["status"] = status
    return query


@router.get("/overview", response_model=OverviewStats)
async def overview(user: dict = Depends(require_admin)):
    today = today_iso()
    sundays = upcoming_sundays(1)
    next_sunday = sundays[0] if sundays else None
    return OverviewStats(
        total_patients=await db.users.count_documents({"role": "patient"}),
        upcoming_bookings=await db.appointments.count_documents(
            {"status": "confirmed", "sunday_date": {"$gte": today}}
        ),
        completed_checkups=await db.appointments.count_documents({"status": "completed"}),
        cancelled_bookings=await db.appointments.count_documents({"status": "cancelled"}),
        next_sunday=next_sunday,
        next_sunday_count=(
            await db.appointments.count_documents({"status": "confirmed", "sunday_date": next_sunday})
            if next_sunday
            else 0
        ),
    )


@router.get("/sundays", response_model=SundayList)
async def list_sundays(user: dict = Depends(require_admin)):
    dates = await db.appointments.distinct("sunday_date")
    return SundayList(sundays=sorted(d for d in dates if d))


@router.get("/appointments", response_model=List[Appointment])
async def list_appointments(
    search: str | None = None,
    sunday_date: str | None = None,
    department: str | None = None,
    status: str | None = None,
    user: dict = Depends(require_admin),
):
    docs = (
        await db.appointments.find(_filters(search, sunday_date, department, status))
        .sort([("sunday_date", ASCENDING), ("token_number", ASCENDING)])
        .to_list(2000)
    )
    return [Appointment(**doc) for doc in docs]


@router.patch("/appointments/{appointment_id}/status", response_model=Appointment)
async def update_status(appointment_id: str, payload: StatusUpdate, user: dict = Depends(require_admin)):
    updated = await db.appointments.find_one_and_update(
        {"id": appointment_id},
        {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    return Appointment(**updated)


@router.delete("/appointments/{appointment_id}")
async def delete_appointment(appointment_id: str, user: dict = Depends(require_admin)):
    result = await db.appointments.delete_one({"id": appointment_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    return {"ok": True}


@router.get("/export")
async def export_csv(
    search: str | None = None,
    sunday_date: str | None = None,
    department: str | None = None,
    status: str | None = None,
    user: dict = Depends(require_admin),
):
    docs = (
        await db.appointments.find(_filters(search, sunday_date, department, status))
        .sort([("sunday_date", ASCENDING), ("token_number", ASCENDING)])
        .to_list(5000)
    )
    buf = io.StringIO()
    buf.write("\ufeff")  # BOM so Excel opens the file cleanly
    writer = csv.writer(buf)
    writer.writerow([label for _, label in CSV_COLUMNS])
    for doc in docs:
        row = []
        for key, _ in CSV_COLUMNS:
            value = doc.get(key)
            if key == "gender" and value:
                value = str(value).capitalize()
            if key == "created_at" and value is not None:
                value = value.strftime("%Y-%m-%d %H:%M")
            row.append("" if value is None else value)
        writer.writerow(row)
    filename = f"camp-registrations-{today_iso()}.csv"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/settings", response_model=CampSettings)
async def read_settings(user: dict = Depends(require_admin)):
    return CampSettings(**(await get_settings()))


@router.put("/settings", response_model=CampSettings)
async def update_settings(payload: CampSettingsUpdate, user: dict = Depends(require_admin)):
    seen: set[str] = set()
    departments: list[dict] = []
    for item in payload.departments:
        name = item.name.strip()
        if len(name) < 2 or name.lower() in seen:
            continue  # skip blank and duplicate specialties
        seen.add(name.lower())
        departments.append({"id": item.id or str(uuid.uuid4()), "name": name, "active": item.active})
    existing = await get_settings()
    doc = {
        "id": "camp",
        "booking_enabled": payload.booking_enabled,
        "departments": departments,
        "camp_time": payload.camp_time.strip(),
        "location": payload.location.strip(),
        "organization": existing.get("organization", "Agrawal Vikash Jankalyan Samiti"),
    }
    await db.settings.update_one({"id": "camp"}, {"$set": doc}, upsert=True)
    return CampSettings(**doc)
