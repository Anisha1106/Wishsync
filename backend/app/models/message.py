from sqlalchemy import Column, Integer, String, Date, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class BirthdayMessage(Base):
    __tablename__ = "birthday_messages"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False, index=True)
    scheduled_for_date = Column(Date, nullable=False, index=True)
    target_delivery_time = Column(DateTime(timezone=True), nullable=False, index=True)
    content = Column(Text, nullable=False)
    tone = Column(String(50), default="friendly", nullable=False)
    length_preference = Column(String(50), default="short", nullable=False)
    retrieved_memory_ids = Column(Text, nullable=True)  # JSON string of source memory ids
    status = Column(String(50), default="scheduled", nullable=False, index=True)  # pending, scheduled, sent, failed, cancelled, manually_copied
    platform = Column(String(50), default="telegram", nullable=False)
    recipient = Column(String(255), nullable=False)
    generated_by_ai = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="birthday_messages")
    contact = relationship("Contact", back_populates="messages")
    logs = relationship("MessageLog", back_populates="message", cascade="all, delete-orphan")
    scheduled_job = relationship("ScheduledJob", back_populates="message", uselist=False)


class MessageLog(Base):
    __tablename__ = "message_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    message_id = Column(Integer, ForeignKey("birthday_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)
    recipient = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False)  # success, failed, retrying
    response_payload = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    executed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    message = relationship("BirthdayMessage", back_populates="logs")

