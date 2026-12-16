dress"""Seed the Sunday Health Camp database: admin, camp settings, demo patients and
appointments across past + upcoming Sundays. Idempotent — skips when the admin exists.

Usage: cd /app/backend && python seed.py
"""

import asyncio
import uuid
from datetime import datetime, timedelta, timezone

from lib.db import client, db, ensure_indexes
from lib.dates import upcoming_sundays
from lib.security import hash_password

ADMIN_EMAIL = "goyalashu167@gmail.com"
ADMIN_PASSWORD = "Avjs@2026"
PATIENT_PASSWORD = "Patient@123"
ORGANIZATION = "Agrawal Vikash Jankalyan Samiti"

DEPARTMENTS = ["General Physician", "Eye Checkup", "Dental", "Orthopedic", "Pediatric"]

# full_name, phone (None = email-only account), email (None = phone-only), age, gender, address
PATIENTS = [
    {"full_name": "Ramesh Gupta", "phone": "9876543210", "email": "ramesh.gupta@example.com", "age": 62, "gender": "male", "address": "12/4, Gandhi Nagar, Sector 8, Jaipur"},
    {"full_name": "Sunita Devi", "phone": "9812345678", "email": "sunita.devi@example.com", "age": 54, "gender": "female", "address": "89, Malviya Road, Malviya Nagar, Jaipur"},
    {"full_name": "Arjun Sharma", "phone": "9898989898", "email": "arjun.sharma@example.com", "age": 34, "gender": "male", "address": "Flat 302, Shanti Apartments, Vaishali Nagar, Jaipur"},
    {"full_name": "Meena Kumari", "phone": "9765432109", "email": "meena.kumari@example.com", "age": 45, "gender": "female", "address": "7, Kishan Marg, C-Scheme, Jaipur"},
    {"full_name": "Mohan Lal Agarwal", "phone": "9922334455", "email": "mohan.agarwal@example.com", "age": 70, "gender": "male", "address": "221, Johari Bazaar Road, Old City, Jaipur"},
    {"full_name": "Priya Singhal", "phone": "9700112233", "email": None, "age": 28, "gender": "female", "address": "44, Jagatpura Road, Near Goner Chowk, Jaipur"},
    {"full_name": "Kavita Rani", "phone": None, "email": "kavita.rani@example.com", "age": 38, "gender": "female", "address": "15, Vidhyut Nagar B, Queens Road, Jaipur"},
    {"full_name": "Dinesh Chand Verma", "phone": "9123456780", "email": "dinesh.verma@example.com", "age": 58, "gender": "male", "address": "6, Tonk Phatak Square, Tonk Road, Jaipur"},
]

# (patient name, sunday slot, department, status, symptoms) — slot: "past2"|"past1"|"next0"|"next1"|"next2"
BOOKINGS = [
    ("Ramesh Gupta", "past1", "General Physician", "completed", "Frequent headaches and dizziness"),
    ("Meena Kumari", "past1", "Eye Checkup", "completed", "Blurred vision in the right eye"),
    ("Mohan Lal Agarwal", "past1", "Orthopedic", "completed", "Knee pain while walking"),
    ("Sunita Devi", "past2", "Dental", "completed", "Sensitivity in lower molars"),
    ("Dinesh Chand Verma", "past2", "General Physician", "completed", "Seasonal cough and cold"),
    ("Ramesh Gupta", "next0", "Eye Checkup", "confirmed", "Yearly eye check-up"),
    ("Arjun Sharma", "next0", "General Physician", "confirmed", "Recurring acidity and fatigue"),
    ("Priya Singhal", "next0", "Dental", "confirmed", None),
    ("Kavita Rani", "next0", "Pediatric", "confirmed", "Child had fever last week"),
    ("Arjun Sharma", "next0", "Dental", "cancelled", None),
    ("Sunita Devi", "next1", "General Physician", "confirmed", "Blood pressure follow-up"),
    ("Mohan Lal Agarwal", "next1", "Orthopedic", "confirmed", "Shoulder pain"),
    ("Dinesh Chand Verma", "next1", "Eye Checkup", "confirmed", "Difficulty reading small print"),
    ("Kavita Rani", "next2", "General Physician", "confirmed", "Thyroid review"),
]


def _last_sundays(count: int) -> list[str]:
    """Strictly past Sundays, most recent first."""
    day = datetime.now(timezone.utc).date()
    while day.weekday() != 6:
        day -= timedelta(days=1)
    return [(day - timedelta(days=7 * i)).isoformat() for i in range(1, count + 1)]


def _booking_id(sunday_date: str, token: int) -> str:
    return f"SUN-{sunday_date.replace('-', '')}-{token:03d}"


async def seed() -> None:
    if await db.users.find_one({"role": "admin", "email": ADMIN_EMAIL}):
        print("Seed data already present — nothing to do.")
        return

    now = datetime.now(timezone.utc)

    await db.users.insert_one(
        {
            "id": str(uuid.uuid4()),
            "full_name": "Camp Administrator",
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "account_type": "email",
            "created_at": now,
        }
    )

    await db.settings.update_one(
        {"id": "camp"},
        {
            "$set": {
                "id": "camp",
                "booking_enabled": True,
                "camp_time": "8:00 AM - 2:00 PM",
                "location": "Agrasen Hall, Ram Mandir, M.S. Road, Sabalgarh, Morena, Madhya Pradesh 476229",
                "organization": ORGANIZATION,
                "departments": [{"id": str(uuid.uuid4()), "name": name, "active": True} for name in DEPARTMENTS],
            }
        },
        upsert=True,
    )

    patient_ids: dict[str, str] = {}
    for patient in PATIENTS:
        doc = {
            "id": str(uuid.uuid4()),
            "full_name": patient["full_name"],
            "password_hash": hash_password(PATIENT_PASSWORD),
            "role": "patient",
            "account_type": "email" if not patient["phone"] else "phone",
            "created_at": now - timedelta(days=14),
        }
        if patient["phone"]:
            doc["phone"] = patient["phone"]
        if patient["email"]:
            doc["email"] = patient["email"]
        await db.users.insert_one(doc)
        patient_ids[patient["full_name"]] = doc["id"]

    sundays = upcoming_sundays(3)  # [next, next+1, next+2]
    past = _last_sundays(2)  # [most recent past, one before]
    slots = {"past2": past[1], "past1": past[0], "next0": sundays[0], "next1": sundays[1], "next2": sundays[2]}
    patient_by_name = {p["full_name"]: p for p in PATIENTS}

    token_by_date: dict[str, int] = {}
    for name, slot, department, status, symptoms in BOOKINGS:
        patient = patient_by_name[name]
        sunday_date = slots[slot]
        token = token_by_date.get(sunday_date, 0) + 1
        token_by_date[sunday_date] = token
        created = now - timedelta(days={"past2": 16, "past1": 9, "next0": 3, "next1": 2, "next2": 1}[slot])
        await db.appointments.insert_one(
            {
                "id": str(uuid.uuid4()),
                "booking_id": _booking_id(sunday_date, token),
                "token_number": token,
                "user_id": patient_ids[name],
                "full_name": name,
                "age": patient["age"],
                "gender": patient["gender"],
                "phone": patient["phone"] or "9000000000",
                "email": patient["email"],
                "address": patient["address"],
                "sunday_date": sunday_date,
                "department": department,
                "symptoms": symptoms,
                "status": status,
                "created_at": created,
                "updated_at": created,
            }
        )

    for sunday_date, highest in token_by_date.items():
        await db.counters.update_one({"_id": f"token:{sunday_date}"}, {"$set": {"seq": highest}}, upsert=True)

    await ensure_indexes()
    print(f"Seeded: 1 admin ({ADMIN_EMAIL}), {len(PATIENTS)} patients, {len(BOOKINGS)} appointments.")
    print(f"Upcoming camp Sundays: {', '.join(sundays)}")
    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
