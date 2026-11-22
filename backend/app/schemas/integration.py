from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


class PlatformConnectRequest(BaseModel):
    credentials: Dict[str, Any] = Field(
        ...,
        description="Dictionary containing platform API keys/tokens (e.g. {'bot_token': '...'} or {'phone_number_id': '...', 'access_token': '...'})"
    )


class PlatformStatusResponse(BaseModel):
    platform: str
    is_connected: bool
    is_active: bool
    account_details: Optional[Dict[str, Any]] = None
    verified_at: Optional[datetime] = None
    official_api_info: str

    model_config = ConfigDict(from_attributes=True)

