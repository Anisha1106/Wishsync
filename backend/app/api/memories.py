from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.memory import MemoryCreate, MemoryUpdate, MemoryResponse
from app.services.memory_service import MemoryService

router = APIRouter(tags=["Personal Memory Bank"])


@router.post("/contacts/{contact_id}/memories", response_model=MemoryResponse, status_code=status.HTTP_201_CREATED)
def add_memory(
    contact_id: int,
    memory_in: MemoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add a new memory/interest for a contact and automatically compute vector embeddings."""
    return MemoryService.add_memory(db, current_user, contact_id, memory_in)


@router.get("/contacts/{contact_id}/memories", response_model=List[MemoryResponse])
def get_contact_memories(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve all personal memories stored for a contact."""
    return MemoryService.get_memories_for_contact(db, current_user, contact_id)


@router.get("/memories/{id}", response_model=MemoryResponse)
def get_memory(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get single memory by ID."""
    memory = MemoryService.get_memory_by_id(db, current_user, id)
    return MemoryResponse.model_validate(memory)


@router.put("/memories/{id}", response_model=MemoryResponse)
def update_memory(
    id: int,
    memory_in: MemoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update memory and refresh embeddings."""
    return MemoryService.update_memory(db, current_user, id, memory_in)


@router.delete("/memories/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_memory(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a memory and associated embeddings."""
    MemoryService.delete_memory(db, current_user, id)
    return None

