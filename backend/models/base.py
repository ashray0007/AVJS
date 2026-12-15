"""Shared Pydantic base for API models.

Mongo hands back naive datetimes (BSON stores UTC); normalising them here keeps
Pydantic serialising with a UTC offset so `new Date(...)` parses correctly in the browser.
"""

from datetime import datetime, timezone

from pydantic import BaseModel, model_validator


class ApiModel(BaseModel):
    @model_validator(mode="before")
    @classmethod
    def _naive_datetimes_to_utc(cls, data: object) -> object:
        if isinstance(data, dict):
            for key, value in data.items():
                if isinstance(value, datetime) and value.tzinfo is None:
                    data[key] = value.replace(tzinfo=timezone.utc)
        return data
