from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    default_timezone = Column(String(100), default="UTC", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    contacts = relationship("Contact", back_populates="user", cascade="all, delete-orphan")
    memories = relationship("ContactMemory", back_populates="user", cascade="all, delete-orphan")
    platform_connections = relationship("PlatformConnection", back_populates="user", cascade="all, delete-orphan")
    birthday_messages = relationship("BirthdayMessage", back_populates="user", cascade="all, delete-orphan")
    scheduled_jobs = relationship("ScheduledJob", back_populates="user", cascade="all, delete-orphan")

