from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class GenerateWishRequest(BaseModel):
    contact_id: int
    tone: Optional[str] = Field("friendly", description="funny, emotional, friendly, casual, professional")
    length: Optional[str] = Field("short", description="short or long")
    custom_instructions: Optional[str] = Field(None, max_length=500)


class GenerateWishResponse(BaseModel):
    generated_message: str
    recipient_name: str
    relationship: str
    tone: str
    length: str
    retrieved_memories: List[Dict[str, Any]]
    source_memory_ids: List[int]
    is_fallback: bool
    prompt_preview: str

