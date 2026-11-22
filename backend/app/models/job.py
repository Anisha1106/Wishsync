from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class ScheduledJob(Base):
    __tablename__ = "scheduled_jobs"
    __table_args__ = (
        UniqueConstraint("contact_id", "target_year", name="uq_contact_year"),
    )

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False, index=True)
    message_id = Column(Integer, ForeignKey("birthday_messages.id", ondelete="SET NULL"), nullable=True, index=True)
    target_year = Column(Integer, nullable=False)
    scheduled_delivery_utc = Column(DateTime(timezone=True), nullable=False, index=True)
    recipient_timezone = Column(String(100), nullable=False)
    status = Column(String(50), default="pending", nullable=False, index=True)  # pending, executing, completed, failed, cancelled
    celery_task_id = Column(String(255), nullable=True)
    attempts = Column(Integer, default=0, nullable=False)
    last_error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="scheduled_jobs")
    contact = relationship("Contact", back_populates="scheduled_jobs")
    message = relationship("BirthdayMessage", back_populates="scheduled_job")

