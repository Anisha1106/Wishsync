from datetime import date, datetime, time, timedelta, timezone
from typing import Tuple
import pytz


def is_leap_year(year: int) -> bool:
    """Check if a given year is a leap year."""
    return (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)


def get_recipient_timezone(tz_name: str) -> pytz.BaseTzInfo:
    """Safely resolve a timezone name, falling back to UTC if invalid."""
    try:
        return pytz.timezone(tz_name)
    except Exception:
        return pytz.UTC


def calculate_next_birthday(birth_date: date, tz_name: str = "UTC", from_dt_utc: datetime = None) -> Tuple[int, date, datetime]:
    """
    Calculate the next occurrence of a contact's birthday and the exact UTC timestamp
    corresponding to 12:00:00 AM (midnight) in the recipient's timezone.

    Handles:
    - Recurring yearly birthdays
    - Leap years (Feb 29 on non-leap years delivers on Feb 28 so wishes are never missed)
    - Timezone offset conversion to UTC
    - Safe idempotent calculation

    Returns:
        (target_year, scheduled_date_local, scheduled_delivery_utc)
    """
    tz = get_recipient_timezone(tz_name)
    now_utc = from_dt_utc or datetime.now(timezone.utc)
    now_local = now_utc.astimezone(tz)
    current_year = now_local.year

    birth_month = birth_date.month
    birth_day = birth_date.day

    def resolve_date_for_year(year: int) -> date:
        if birth_month == 2 and birth_day == 29:
            if not is_leap_year(year):
                # Standard convention: deliver on Feb 28 on non-leap years
                return date(year, 2, 28)
        return date(year, birth_month, birth_day)

    target_date_this_year = resolve_date_for_year(current_year)
    # Midnight in recipient's timezone
    target_dt_local = tz.localize(datetime.combine(target_date_this_year, time(0, 0, 0)))

    # If midnight today has already passed in their local timezone, schedule for next year
    if target_dt_local <= now_local:
        target_year = current_year + 1
        target_date = resolve_date_for_year(target_year)
        target_dt_local = tz.localize(datetime.combine(target_date, time(0, 0, 0)))
    else:
        target_year = current_year
        target_date = target_date_this_year

    target_dt_utc = target_dt_local.astimezone(timezone.utc)
    return target_year, target_date, target_dt_utc


def days_until_next_birthday(birth_date: date, tz_name: str = "UTC") -> int:
    """Calculate the number of calendar days remaining until the contact's next birthday."""
    _, target_date, target_dt_utc = calculate_next_birthday(birth_date, tz_name)
    tz = get_recipient_timezone(tz_name)
    now_local = datetime.now(timezone.utc).astimezone(tz).date()
    diff = (target_date - now_local).days
    return max(0, diff)


def is_birthday_today(birth_date: date, tz_name: str = "UTC") -> bool:
    """Check if today is the contact's birthday in their local timezone."""
    tz = get_recipient_timezone(tz_name)
    now_local = datetime.now(timezone.utc).astimezone(tz).date()
    # Check month and day (with Feb 29 handling)
    if birth_date.month == 2 and birth_date.day == 29 and not is_leap_year(now_local.year):
        return now_local.month == 2 and now_local.day == 28
    return now_local.month == birth_date.month and now_local.day == birth_date.day

