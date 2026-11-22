from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.contact import ContactCreate, ContactUpdate, ContactResponse
from app.services.contact_service import ContactService

router = APIRouter(prefix="/contacts", tags=["Contacts"])


@router.get("", response_model=List[ContactResponse])
def list_contacts(
    search: Optional[str] = Query(None, description="Search by name or relationship"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all contacts belonging to the authenticated user, sorted by upcoming birthdays."""
    return ContactService.get_contacts(db, current_user, search=search)


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def create_contact(
    contact_in: ContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new contact and calculate upcoming birthday metadata."""
    contact = ContactService.create_contact(db, current_user, contact_in)
    return ContactService.get_contact_response(contact, db)


@router.get("/{id}", response_model=ContactResponse)
def get_contact(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get single contact by ID, ensuring user data isolation."""
    contact = ContactService.get_contact_by_id(db, current_user, id)
    return ContactService.get_contact_response(contact, db)


@router.put("/{id}", response_model=ContactResponse)
def update_contact(
    id: int,
    contact_in: ContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update contact information and recalculate schedules if needed."""
    contact = ContactService.update_contact(db, current_user, id, contact_in)
    return ContactService.get_contact_response(contact, db)


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete contact and all associated memories, embeddings, and scheduled messages."""
    ContactService.delete_contact(db, current_user, id)
    return None

