from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class MemoryBase(BaseModel):
    category: str = Field(
        default="shared_memory",
        description="Category: shared_memory, hobby, interest, event, preference"
    )
    title: Optional[str] = Field(None, max_length=255)
    content: str = Field(..., min_length=3, description="Memory details or interest notes")
    emotional_tone: Optional[str] = Field(None, max_length=50)  # nostalgic, funny, emotional, cheerful
    importance_score: int = Field(default=3, ge=1, le=5, description="Priority weight (1-5)")


class MemoryCreate(MemoryBase):
    pass


class MemoryUpdate(BaseModel):
    category: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = Field(None, min_length=3)
    emotional_tone: Optional[str] = None
    importance_score: Optional[int] = Field(None, ge=1, le=5)


class MemoryResponse(MemoryBase):
    id: int
    user_id: int
    contact_id: int
    chunks_count: Optional[int] = 0
    has_embeddings: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

