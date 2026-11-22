from celery import Celery
from celery.schedules import crontab
from app.config import settings

celery_app = Celery(
    "wishsync",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.tasks.birthday_tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=120,
    broker_connection_retry_on_startup=True,
    beat_schedule={
        "scan-due-birthdays-every-minute": {
            "task": "app.tasks.birthday_tasks.scan_and_dispatch_due_birthdays",
            "schedule": 60.0,  # Run every 60 seconds
        },
    }
)

