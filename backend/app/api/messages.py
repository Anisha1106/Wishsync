from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.message import BirthdayMessage
from app.models.contact import Contact
from app.schemas.message import (
    ScheduleMessageRequest,
    BirthdayMessageResponse,
    ScheduledJobResponse
)
from app.services.scheduling_service import SchedulingService

router = APIRouter(prefix="/messages", tags=["Messages & Scheduling"])


@router.post("/schedule", response_model=BirthdayMessageResponse, status_code=status.HTTP_201_CREATED)
def schedule_birthday_message(
    request: ScheduleMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Schedule a birthday wish for 12:00 AM recipient timezone.
    If no content is provided, custom RAG auto-generates a personalized wish.
    """
    msg_resp, _ = SchedulingService.schedule_birthday(db, current_user, request)
    return msg_resp


@router.get("/scheduled", response_model=List[BirthdayMessageResponse])
def get_scheduled_messages(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all currently pending and scheduled birthday wishes for the user."""
    return SchedulingService.get_scheduled_messages(db, current_user)


@router.get("/history", response_model=List[BirthdayMessageResponse])
def get_message_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List message delivery history including sent, failed, and cancelled records."""
    return SchedulingService.get_message_history(db, current_user)


@router.get("/{id}", response_model=BirthdayMessageResponse)
def get_message(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get single message details and status."""
    msg = db.query(BirthdayMessage).filter(
        BirthdayMessage.id == id,
        BirthdayMessage.user_id == current_user.id
    ).first()
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

    contact = db.query(Contact).filter(Contact.id == msg.contact_id).first()
    return SchedulingService._to_message_response(msg, contact)


@router.delete("/{id}/schedule", status_code=status.HTTP_204_NO_CONTENT)
def cancel_message(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancel a scheduled birthday message and unschedule background job."""
    SchedulingService.cancel_scheduled_message(db, current_user, id)
    return None


@router.post("/{id}/send-now", response_model=BirthdayMessageResponse)
def send_now(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Trigger immediate transmission of a message or retry a failed delivery."""
    return SchedulingService.send_now(db, current_user, id)


@router.post("/{id}/mark-copied", response_model=BirthdayMessageResponse)
def mark_as_copied(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Fallback tracking: mark message as manually copied by the user
    for personal accounts without official automation APIs.
    """
    msg = db.query(BirthdayMessage).filter(
        BirthdayMessage.id == id,
        BirthdayMessage.user_id == current_user.id
    ).first()
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

    msg.status = "manually_copied"
    db.commit()
    db.refresh(msg)
    contact = db.query(Contact).filter(Contact.id == msg.contact_id).first()
    return SchedulingService._to_message_response(msg, contact)

