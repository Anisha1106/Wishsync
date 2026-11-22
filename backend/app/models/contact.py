from sqlalchemy import Column, Integer, String, Date, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class Contact(Base):
    __tablename__ = "contacts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=True)
    birth_date = Column(Date, nullable=False, index=True)
    preferred_platform = Column(String(50), default="telegram", nullable=False)
    recipient_identifier = Column(String(255), nullable=False)
    timezone = Column(String(100), default="UTC", nullable=False)
    auto_send_enabled = Column(Boolean, default=True, nullable=False)
    relationship_type = Column(String(100), default="Friend", nullable=False)
    preferred_tone = Column(String(50), default="friendly", nullable=False)
    custom_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="contacts")
    memories = relationship("ContactMemory", back_populates="contact", cascade="all, delete-orphan")
    messages = relationship("BirthdayMessage", back_populates="contact", cascade="all, delete-orphan")
    scheduled_jobs = relationship("ScheduledJob", back_populates="contact", cascade="all, delete-orphan")

    @property
    def full_name(self) -> str:
        if self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name

