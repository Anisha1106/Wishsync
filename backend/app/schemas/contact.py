from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class ContactBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    birth_date: date
    preferred_platform: str = Field(default="telegram", max_length=50)  # telegram, whatsapp, instagram, mock, manual
    recipient_identifier: str = Field(..., min_length=1, max_length=255)  # Telegram Chat ID, phone, IG username
    timezone: str = Field(default="UTC", max_length=100)
    auto_send_enabled: bool = True
    relationship_type: str = Field(default="Friend", max_length=100)  # Friend, Family, Colleague, Partner, Mentor
    preferred_tone: str = Field(default="friendly", max_length=50)  # funny, emotional, friendly, casual, professional
    custom_notes: Optional[str] = None


class ContactCreate(ContactBase):
    pass


class ContactUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    birth_date: Optional[date] = None
    preferred_platform: Optional[str] = Field(None, max_length=50)
    recipient_identifier: Optional[str] = Field(None, min_length=1, max_length=255)
    timezone: Optional[str] = Field(None, max_length=100)
    auto_send_enabled: Optional[bool] = None
    relationship_type: Optional[str] = Field(None, max_length=100)
    preferred_tone: Optional[str] = Field(None, max_length=50)
    custom_notes: Optional[str] = None


class ContactResponse(ContactBase):
    id: int
    user_id: int
    full_name: str
    days_until_birthday: Optional[int] = None
    is_birthday_today: Optional[bool] = None
    memories_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
