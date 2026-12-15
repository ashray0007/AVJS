"""Server-side date helpers. The pod clock is UTC — anchor "today" here, never in the browser."""

import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo


def today_iso(tz: str | None = None) -> str:
    """Today's date as YYYY-MM-DD in `tz` (default: APP_TZ env, else UTC)."""
    zone = tz or os.environ.get("APP_TZ", "UTC")
    return datetime.now(ZoneInfo(zone)).strftime("%Y-%m-%d")


def upcoming_sundays(count: int = 12, tz: str | None = None) -> list[str]:
    """The next `count` Sundays (today included if today is Sunday) as YYYY-MM-DD, earliest first."""
    zone = tz or os.environ.get("APP_TZ", "UTC")
    today = datetime.now(ZoneInfo(zone)).date()
    start = today if today.weekday() == 6 else today + timedelta(days=6 - today.weekday())
    return [(start + timedelta(days=7 * i)).isoformat() for i in range(count)]
