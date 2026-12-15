"""Camp settings access — single settings doc (`id: "camp"`), defaults when unset."""

import uuid

from lib.db import db
from models.camp import CampSettings, DepartmentItem

_ORGANIZATION = "Agrawal Vikash Jankalyan Samiti"


def default_departments() -> list[dict]:
    return [
        {"id": str(uuid.uuid4()), "name": name, "active": True}
        for name in ("General Physician", "Eye Checkup", "Dental", "Orthopedic", "Pediatric")
    ]


def _defaults() -> dict:
    return CampSettings(departments=[DepartmentItem(**d) for d in default_departments()]).model_dump()


async def get_settings() -> dict:
    doc = await db.settings.find_one({"id": "camp"})
    if doc:
        return doc
    return _defaults()
