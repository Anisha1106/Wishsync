from datetime import date, datetime, timezone
import pytz
from fastapi import status

from app.core.date_utils import (
    calculate_next_birthday,
    is_leap_year,
    days_until_next_birthday,
    is_birthday_today
)


def test_leap_year_handling():
    # 2024 is leap, 2025 is not, 2028 is leap, 1900 is not, 2000 is leap
    assert is_leap_year(2024) is True
    assert is_leap_year(2025) is False
    assert is_leap_year(2026) is False
    assert is_leap_year(2028) is True
    assert is_leap_year(1900) is False
    assert is_leap_year(2000) is True

    # Person born on Feb 29
    leap_bday = date(2000, 2, 29)

    # In non-leap year (e.g. 2025), delivers on Feb 28
    ref_dt = datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    target_year, local_date, delivery_utc = calculate_next_birthday(leap_bday, "UTC", from_dt_utc=ref_dt)
    assert target_year == 2025
    assert local_date == date(2025, 2, 28)

    # In leap year (e.g. 2028), delivers on Feb 29
    ref_leap = datetime(2028, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    target_year_leap, local_date_leap, delivery_utc_leap = calculate_next_birthday(leap_bday, "UTC", from_dt_utc=ref_leap)
    assert target_year_leap == 2028
    assert local_date_leap == date(2028, 2, 29)


def test_timezone_midnight_conversion():
    # Birthday on August 15 in Asia/Kolkata (UTC+5:30)
    bday = date(1996, 8, 15)
    ref_dt = datetime(2026, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    target_year, local_date, delivery_utc = calculate_next_birthday(bday, "Asia/Kolkata", from_dt_utc=ref_dt)

    assert target_year == 2026
    assert local_date == date(2026, 8, 15)

    # 12:00 AM on August 15 in Asia/Kolkata corresponds to 18:30 (6:30 PM) on August 14 UTC
    assert delivery_utc.year == 2026
    assert delivery_utc.month == 8
    assert delivery_utc.day == 14
    assert delivery_utc.hour == 18
    assert delivery_utc.minute == 30


def test_schedule_message_and_prevent_duplicates(client, auth_headers):
    # 1. Create Contact
    contact_res = client.post("/api/contacts", json={
        "first_name": "Oliver",
        "last_name": "Queen",
        "birth_date": "1991-11-20",
        "recipient_identifier": "@greenarrow",
        "timezone": "America/New_York",
        "preferred_platform": "mock"
    }, headers=auth_headers)
    contact_id = contact_res.json()["id"]

    # 2. Schedule message
    sched_res = client.post("/api/messages/schedule", json={
        "contact_id": contact_id,
        "content": "Happy Birthday Oliver! Have an awesome day in Star City!",
        "tone": "friendly"
    }, headers=auth_headers)
    assert sched_res.status_code == status.HTTP_201_CREATED
    data = sched_res.json()
    assert data["contact_id"] == contact_id
    assert data["status"] == "scheduled"
    message_id = data["id"]

    # 3. Schedule again for same contact -> should update existing without creating duplicate
    resched = client.post("/api/messages/schedule", json={
        "contact_id": contact_id,
        "content": "Updated wish for Oliver!",
        "tone": "funny"
    }, headers=auth_headers)
    assert resched.status_code == status.HTTP_201_CREATED
    assert resched.json()["content"] == "Updated wish for Oliver!"

    # 4. List scheduled messages
    list_res = client.get("/api/messages/scheduled", headers=auth_headers)
    assert list_res.status_code == status.HTTP_200_OK
    assert len(list_res.json()) == 1

    # 5. Cancel message
    cancel_res = client.delete(f"/api/messages/{message_id}/schedule", headers=auth_headers)
    assert cancel_res.status_code == status.HTTP_204_NO_CONTENT

    # Verify no scheduled messages active
    list_after = client.get("/api/messages/scheduled", headers=auth_headers)
    assert len(list_after.json()) == 0

