from datetime import datetime, timezone
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.contact import Contact
from app.models.message import BirthdayMessage, MessageLog
from app.models.job import ScheduledJob
from app.services.contact_service import ContactService
from app.core.date_utils import is_birthday_today

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Dict[str, Any]:
    """
    Consolidated real-time analytics for the WishSync Dashboard:
    - Total contacts
    - Today's birthdays count & details
    - Upcoming birthdays count
    - Scheduled messages count
    - Messages successfully sent count
    - Failed messages count
    - Upcoming 5 birthdays
    - Recent delivery logs
    """
    contacts = db.query(Contact).filter(Contact.user_id == current_user.id).all()
    total_contacts = len(contacts)

    today_birthdays = []
    upcoming_contacts = []
    for c in contacts:
        contact_dto = ContactService.get_contact_response(c, db)
        if contact_dto.is_birthday_today:
            today_birthdays.append(contact_dto)
        elif contact_dto.days_until_birthday is not None and contact_dto.days_until_birthday <= 30:
            upcoming_contacts.append(contact_dto)

    upcoming_contacts.sort(key=lambda x: x.days_until_birthday)

    # Message counts
    scheduled_count = db.query(BirthdayMessage).filter(
        BirthdayMessage.user_id == current_user.id,
        BirthdayMessage.status.in_(["scheduled", "pending"])
    ).count()

    sent_count = db.query(BirthdayMessage).filter(
        BirthdayMessage.user_id == current_user.id,
        BirthdayMessage.status.in_(["sent", "manually_copied"])
    ).count()

    failed_count = db.query(BirthdayMessage).filter(
        BirthdayMessage.user_id == current_user.id,
        BirthdayMessage.status == "failed"
    ).count()

    # Recent 5 message logs
    recent_logs = (
        db.query(MessageLog)
        .join(BirthdayMessage, MessageLog.message_id == BirthdayMessage.id)
        .filter(BirthdayMessage.user_id == current_user.id)
        .order_by(MessageLog.executed_at.desc())
        .limit(5)
        .all()
    )

    logs_data = []
    for log in recent_logs:
        logs_data.append({
            "id": log.id,
            "message_id": log.message_id,
            "platform": log.platform,
            "recipient": log.recipient,
            "status": log.status,
            "error_message": log.error_message,
            "executed_at": log.executed_at.isoformat() if log.executed_at else None
        })

    return {
        "total_contacts": total_contacts,
        "today_birthdays_count": len(today_birthdays),
        "upcoming_birthdays_count": len(upcoming_contacts),
        "scheduled_messages_count": scheduled_count,
        "sent_messages_count": sent_count,
        "failed_messages_count": failed_count,
        "today_birthdays": today_birthdays,
        "upcoming_birthdays": upcoming_contacts[:5],
        "recent_logs": logs_data
    }

