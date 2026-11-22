from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status

from app.models.contact import Contact
from app.models.user import User
from app.models.memory import ContactMemory
from app.schemas.contact import ContactCreate, ContactUpdate, ContactResponse
from app.core.date_utils import days_until_next_birthday, is_birthday_today, calculate_next_birthday


class ContactService:
    @staticmethod
    def get_contact_response(contact: Contact, db: Session) -> ContactResponse:
        """Helper to serialize a Contact model into ContactResponse with computed fields."""
        days_left = days_until_next_birthday(contact.birth_date, contact.timezone)
        today = is_birthday_today(contact.birth_date, contact.timezone)
        memories_count = db.query(ContactMemory).filter(ContactMemory.contact_id == contact.id).count()

        resp = ContactResponse.model_validate(contact)
        resp.days_until_birthday = days_left
        resp.is_birthday_today = today
        resp.memories_count = memories_count
        return resp

    @staticmethod
    def create_contact(db: Session, user: User, contact_in: ContactCreate) -> Contact:
        """Create a new contact owned by the authenticated user."""
        contact = Contact(
            user_id=user.id,
            first_name=contact_in.first_name.strip(),
            last_name=contact_in.last_name.strip() if contact_in.last_name else None,
            birth_date=contact_in.birth_date,
            preferred_platform=contact_in.preferred_platform.lower(),
            recipient_identifier=contact_in.recipient_identifier.strip(),
            timezone=contact_in.timezone or user.default_timezone or "UTC",
            auto_send_enabled=contact_in.auto_send_enabled,
            relationship_type=contact_in.relationship_type,
            preferred_tone=contact_in.preferred_tone,
            custom_notes=contact_in.custom_notes,
        )
        db.add(contact)
        db.commit()
        db.refresh(contact)
        return contact

    @staticmethod
    def get_contacts(
        db: Session,
        user: User,
        search: Optional[str] = None,
        sort_by_birthday: bool = True
    ) -> List[ContactResponse]:
        """Fetch all contacts owned by the user, with optional search and birthday sorting."""
        query = db.query(Contact).filter(Contact.user_id == user.id)

        if search:
            search_term = f"%{search.strip()}%"
            query = query.filter(
                (Contact.first_name.ilike(search_term)) |
                (Contact.last_name.ilike(search_term)) |
                (Contact.relationship_type.ilike(search_term))
            )

        contacts = query.all()
        result = [ContactService.get_contact_response(c, db) for c in contacts]

        if sort_by_birthday:
            result.sort(key=lambda x: (x.days_until_birthday if x.days_until_birthday is not None else 999))

        return result

    @staticmethod
    def get_contact_by_id(db: Session, user: User, contact_id: int) -> Contact:
        """Retrieve a specific contact ensuring user ownership."""
        contact = db.query(Contact).filter(
            Contact.id == contact_id,
            Contact.user_id == user.id
        ).first()

        if not contact:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Contact with ID {contact_id} not found"
            )
        return contact

    @staticmethod
    def update_contact(
        db: Session,
        user: User,
        contact_id: int,
        contact_in: ContactUpdate
    ) -> Contact:
        """Update contact fields with change detection for birthday/timezone."""
        contact = ContactService.get_contact_by_id(db, user, contact_id)
        update_data = contact_in.model_dump(exclude_unset=True)

        for field, value in update_data.items():
            if value is not None and hasattr(contact, field):
                setattr(contact, field, value)

        db.commit()
        db.refresh(contact)
        return contact

    @staticmethod
    def delete_contact(db: Session, user: User, contact_id: int) -> None:
        """Delete a contact and all cascade-related data."""
        contact = ContactService.get_contact_by_id(db, user, contact_id)
        db.delete(contact)
        db.commit()

