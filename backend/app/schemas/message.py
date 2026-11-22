from datetime import date, datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


class ScheduleMessageRequest(BaseModel):
    contact_id: int
    content: Optional[str] = Field(None, description="Custom wish message, or leave blank to auto-generate via AI RAG")
    tone: Optional[str] = Field("friendly", description="funny, emotional, friendly, casual, professional")
    length: Optional[str] = Field("short", description="short or long")


class BirthdayMessageResponse(BaseModel):
    id: int
    user_id: int
    contact_id: int
    contact_name: str
    scheduled_for_date: date
    target_delivery_time: datetime
    content: str
    tone: str
    length_preference: str
    status: str  # pending, scheduled, sent, failed, cancelled, manually_copied
    platform: str
    recipient: str
    generated_by_ai: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ScheduledJobResponse(BaseModel):
    id: int
    user_id: int
    contact_id: int
    contact_name: str
    message_id: Optional[int]
    target_year: int
    scheduled_delivery_utc: datetime
    recipient_timezone: str
    status: str  # pending, executing, completed, failed, cancelled
    attempts: int
    last_error: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MessageLogResponse(BaseModel):
    id: int
    message_id: int
    platform: str
    recipient: str
    status: str  # success, failed
    response_payload: Optional[str]
    error_message: Optional[str]
    executed_at: datetime

    model_config = ConfigDict(from_attributes=True)

