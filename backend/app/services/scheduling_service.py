import json
from datetime import datetime, timezone
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.contact import Contact
from app.models.user import User
from app.models.message import BirthdayMessage, MessageLog
from app.models.job import ScheduledJob
from app.models.integration import PlatformConnection
from app.schemas.message import (
    ScheduleMessageRequest,
    BirthdayMessageResponse,
    ScheduledJobResponse
)
from app.core.date_utils import calculate_next_birthday
from app.services.contact_service import ContactService
from app.llm.generator import generate_wish
from app.schemas.ai import GenerateWishRequest
from app.messaging.factory import MessagingFactory


class SchedulingService:
    @staticmethod
    def _to_message_response(msg: BirthdayMessage, contact: Contact) -> BirthdayMessageResponse:
        return BirthdayMessageResponse(
            id=msg.id,
            user_id=msg.user_id,
            contact_id=msg.contact_id,
            contact_name=contact.full_name,
            scheduled_for_date=msg.scheduled_for_date,
            target_delivery_time=msg.target_delivery_time,
            content=msg.content,
            tone=msg.tone,
            length_preference=msg.length_preference,
            status=msg.status,
            platform=msg.platform,
            recipient=msg.recipient,
            generated_by_ai=msg.generated_by_ai,
            created_at=msg.created_at,
            updated_at=msg.updated_at
        )

    @staticmethod
    def _to_job_response(job: ScheduledJob, contact: Contact) -> ScheduledJobResponse:
        return ScheduledJobResponse(
            id=job.id,
            user_id=job.user_id,
            contact_id=job.contact_id,
            contact_name=contact.full_name,
            message_id=job.message_id,
            target_year=job.target_year,
            scheduled_delivery_utc=job.scheduled_delivery_utc,
            recipient_timezone=job.recipient_timezone,
            status=job.status,
            attempts=job.attempts,
            last_error=job.last_error,
            created_at=job.created_at
        )

    @staticmethod
    def schedule_birthday(
        db: Session,
        user: User,
        request: ScheduleMessageRequest
    ) -> Tuple[BirthdayMessageResponse, ScheduledJobResponse]:
        """
        Schedule a personalized birthday wish for a contact.
        - Calculates target delivery date at 12:00 AM in contact timezone.
        - Prevents duplicate schedules for the same target year.
        - Generates message via AI RAG if no custom content provided.
        - Saves BirthdayMessage and ScheduledJob atomically.
        """
        contact = ContactService.get_contact_by_id(db, user, request.contact_id)
        target_year, local_date, delivery_utc = calculate_next_birthday(
            contact.birth_date,
            contact.timezone
        )

        # Check for existing scheduled job for this contact and year
        existing_job = db.query(ScheduledJob).filter(
            ScheduledJob.contact_id == contact.id,
            ScheduledJob.target_year == target_year
        ).first()

        content = request.content
        generated_by_ai = False
        source_memory_ids = []

        if not content or not content.strip():
            # Auto-generate using RAG
            ai_resp = generate_wish(
                db=db,
                user=user,
                request=GenerateWishRequest(
                    contact_id=contact.id,
                    tone=request.tone or contact.preferred_tone,
                    length=request.length or "short"
                )
            )
            content = ai_resp.generated_message
            generated_by_ai = True
            source_memory_ids = ai_resp.source_memory_ids

        # If job already exists and is pending, update it
        if existing_job:
            if existing_job.message:
                existing_job.message.content = content
                existing_job.message.target_delivery_time = delivery_utc
                existing_job.message.scheduled_for_date = local_date
                existing_job.message.status = "scheduled"
                existing_job.message.platform = contact.preferred_platform
                existing_job.message.recipient = contact.recipient_identifier
                msg = existing_job.message
            else:
                msg = BirthdayMessage(
                    user_id=user.id,
                    contact_id=contact.id,
                    scheduled_for_date=local_date,
                    target_delivery_time=delivery_utc,
                    content=content,
                    tone=request.tone or "friendly",
                    length_preference=request.length or "short",
                    retrieved_memory_ids=json.dumps(source_memory_ids),
                    status="scheduled",
                    platform=contact.preferred_platform,
                    recipient=contact.recipient_identifier,
                    generated_by_ai=generated_by_ai
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)
                existing_job.message_id = msg.id

            existing_job.scheduled_delivery_utc = delivery_utc
            existing_job.recipient_timezone = contact.timezone
            existing_job.status = "pending"
            db.commit()
            db.refresh(existing_job)
            return (
                SchedulingService._to_message_response(msg, contact),
                SchedulingService._to_job_response(existing_job, contact)
            )

        # Create new BirthdayMessage and ScheduledJob
        msg = BirthdayMessage(
            user_id=user.id,
            contact_id=contact.id,
            scheduled_for_date=local_date,
            target_delivery_time=delivery_utc,
            content=content,
            tone=request.tone or "friendly",
            length_preference=request.length or "short",
            retrieved_memory_ids=json.dumps(source_memory_ids),
            status="scheduled",
            platform=contact.preferred_platform,
            recipient=contact.recipient_identifier,
            generated_by_ai=generated_by_ai
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)

        job = ScheduledJob(
            user_id=user.id,
            contact_id=contact.id,
            message_id=msg.id,
            target_year=target_year,
            scheduled_delivery_utc=delivery_utc,
            recipient_timezone=contact.timezone,
            status="pending",
            attempts=0
        )
        db.add(job)
        db.commit()
        db.refresh(job)

        return (
            SchedulingService._to_message_response(msg, contact),
            SchedulingService._to_job_response(job, contact)
        )

    @staticmethod
    def get_scheduled_messages(db: Session, user: User) -> List[BirthdayMessageResponse]:
        """Fetch all upcoming scheduled messages for the user."""
        messages = (
            db.query(BirthdayMessage, Contact)
            .join(Contact, BirthdayMessage.contact_id == Contact.id)
            .filter(
                BirthdayMessage.user_id == user.id,
                BirthdayMessage.status.in_(["scheduled", "pending"])
            )
            .order_by(BirthdayMessage.target_delivery_time.asc())
            .all()
        )
        return [SchedulingService._to_message_response(msg, contact) for msg, contact in messages]

    @staticmethod
    def get_message_history(db: Session, user: User) -> List[BirthdayMessageResponse]:
        """Fetch message delivery history (sent, failed, cancelled, manually_copied)."""
        messages = (
            db.query(BirthdayMessage, Contact)
            .join(Contact, BirthdayMessage.contact_id == Contact.id)
            .filter(BirthdayMessage.user_id == user.id)
            .order_by(BirthdayMessage.updated_at.desc())
            .all()
        )
        return [SchedulingService._to_message_response(msg, contact) for msg, contact in messages]

    @staticmethod
    def cancel_scheduled_message(db: Session, user: User, message_id: int) -> None:
        """Cancel a pending scheduled message and its corresponding job."""
        msg = db.query(BirthdayMessage).filter(
            BirthdayMessage.id == message_id,
            BirthdayMessage.user_id == user.id
        ).first()

        if not msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

        msg.status = "cancelled"
        job = db.query(ScheduledJob).filter(ScheduledJob.message_id == msg.id).first()
        if job:
            job.status = "cancelled"

        db.commit()

    @staticmethod
    def send_now(db: Session, user: User, message_id: int) -> BirthdayMessageResponse:
        """Trigger immediate transmission of a scheduled or failed message."""
        msg = db.query(BirthdayMessage).filter(
            BirthdayMessage.id == message_id,
            BirthdayMessage.user_id == user.id
        ).first()

        if not msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

        contact = db.query(Contact).filter(Contact.id == msg.contact_id).first()

        # Retrieve user's configured credentials for this platform
        conn = db.query(PlatformConnection).filter(
            PlatformConnection.user_id == user.id,
            PlatformConnection.platform == msg.platform,
            PlatformConnection.is_active == True
        ).first()

        credentials = {}
        if conn and conn.credentials_encrypted:
            try:
                credentials = json.loads(conn.credentials_encrypted)
            except Exception:
                pass

        # Send via official adapter
        adapter = MessagingFactory.get_adapter(msg.platform)
        result = adapter.send_message(
            recipient=msg.recipient,
            message=msg.content,
            credentials=credentials
        )

        # Log result
        log_entry = MessageLog(
            message_id=msg.id,
            platform=msg.platform,
            recipient=msg.recipient,
            status="success" if result.success else "failed",
            response_payload=json.dumps(result.raw_response) if result.raw_response else None,
            error_message=result.error_message
        )
        db.add(log_entry)

        if result.success:
            msg.status = "sent"
            job = db.query(ScheduledJob).filter(ScheduledJob.message_id == msg.id).first()
            if job:
                job.status = "completed"
        else:
            msg.status = "failed"
            job = db.query(ScheduledJob).filter(ScheduledJob.message_id == msg.id).first()
            if job:
                job.status = "failed"
                job.last_error = result.error_message

        db.commit()
        db.refresh(msg)
        return SchedulingService._to_message_response(msg, contact)

