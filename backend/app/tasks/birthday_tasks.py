import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.tasks.celery_app import celery_app
from app.models.job import ScheduledJob
from app.models.message import BirthdayMessage, MessageLog
from app.models.contact import Contact
from app.models.integration import PlatformConnection
from app.messaging.factory import MessagingFactory
from app.core.date_utils import calculate_next_birthday


@celery_app.task(name="app.tasks.birthday_tasks.scan_and_dispatch_due_birthdays")
def scan_and_dispatch_due_birthdays() -> int:
    """
    Celery Beat periodic task executed every 60 seconds.
    Scans for scheduled birthday jobs whose delivery timestamp (12:00 AM recipient timezone)
    has arrived or passed, and dispatches them for async delivery.
    """
    db: Session = SessionLocal()
    try:
        now_utc = datetime.now(timezone.utc)
        due_jobs = (
            db.query(ScheduledJob)
            .filter(
                ScheduledJob.status == "pending",
                ScheduledJob.scheduled_delivery_utc <= now_utc
            )
            .all()
        )

        dispatched_count = 0
        for job in due_jobs:
            # Mark as executing to prevent duplicate pickup
            job.status = "executing"
            db.commit()
            deliver_birthday_message.delay(job.id)
            dispatched_count += 1

        return dispatched_count
    finally:
        db.close()


@celery_app.task(
    name="app.tasks.birthday_tasks.deliver_birthday_message",
    bind=True,
    max_retries=3,
    default_retry_delay=60
)
def deliver_birthday_message(self, job_id: int):
    """
    Worker task to execute official API transmission of a scheduled birthday message.
    Enforces idempotency, safe logging, and automatic next-year scheduling upon success.
    """
    db: Session = SessionLocal()
    try:
        job = db.query(ScheduledJob).filter(ScheduledJob.id == job_id).first()
        if not job or job.status == "completed":
            return {"status": "skipped", "reason": "Job not found or already completed"}

        msg = job.message
        if not msg:
            job.status = "failed"
            job.last_error = "Associated message record missing"
            db.commit()
            return {"status": "failed", "error": "Missing message"}

        contact = job.contact
        if not contact:
            job.status = "failed"
            job.last_error = "Associated contact record missing"
            db.commit()
            return {"status": "failed", "error": "Missing contact"}

        # Fetch credentials for platform
        conn = db.query(PlatformConnection).filter(
            PlatformConnection.user_id == job.user_id,
            PlatformConnection.platform == msg.platform,
            PlatformConnection.is_active == True
        ).first()

        credentials = {}
        if conn and conn.credentials_encrypted:
            try:
                credentials = json.loads(conn.credentials_encrypted)
            except Exception:
                pass

        # Execute delivery via official messaging adapter
        adapter = MessagingFactory.get_adapter(msg.platform)
        result = adapter.send_message(
            recipient=msg.recipient,
            message=msg.content,
            credentials=credentials
        )

        # Log delivery attempt
        log = MessageLog(
            message_id=msg.id,
            platform=msg.platform,
            recipient=msg.recipient,
            status="success" if result.success else "failed",
            response_payload=json.dumps(result.raw_response) if result.raw_response else None,
            error_message=result.error_message
        )
        db.add(log)

        if result.success:
            msg.status = "sent"
            job.status = "completed"
            job.last_error = None
            db.commit()

            # Automatically schedule next year's recurring birthday if contact has auto-send enabled
            if contact.auto_send_enabled:
                next_year = job.target_year + 1
                _, next_local_date, next_utc = calculate_next_birthday(
                    contact.birth_date,
                    contact.timezone,
                    from_dt_utc=job.scheduled_delivery_utc
                )
                existing_next = db.query(ScheduledJob).filter(
                    ScheduledJob.contact_id == contact.id,
                    ScheduledJob.target_year == next_year
                ).first()
                if not existing_next:
                    next_job = ScheduledJob(
                        user_id=job.user_id,
                        contact_id=contact.id,
                        target_year=next_year,
                        scheduled_delivery_utc=next_utc,
                        recipient_timezone=contact.timezone,
                        status="pending"
                    )
                    db.add(next_job)
                    db.commit()

            return {"status": "success", "message_id": result.platform_message_id}
        else:
            job.attempts += 1
            job.last_error = result.error_message
            if job.attempts < 3:
                job.status = "pending"
                db.commit()
                # Retry with exponential backoff
                raise self.retry(exc=Exception(result.error_message), countdown=60 * (2 ** job.attempts))
            else:
                job.status = "failed"
                msg.status = "failed"
                db.commit()
                return {"status": "failed", "error": result.error_message}
    except Exception as exc:
        if self.request.retries < self.max_retries:
            raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))
        return {"status": "failed", "error": str(exc)}
    finally:
        db.close()

