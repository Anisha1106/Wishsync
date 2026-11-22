from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.memory import ContactMemory
from app.models.embedding import MemoryEmbedding
from app.models.contact import Contact
from app.models.user import User
from app.schemas.memory import MemoryCreate, MemoryUpdate, MemoryResponse
from app.services.contact_service import ContactService
from app.rag.chunker import split_text_into_chunks
from app.llm.embeddings import get_embedding_sync


class MemoryService:
    @staticmethod
    def _create_embeddings_for_memory(db: Session, user_id: int, contact_id: int, memory: ContactMemory) -> int:
        """Helper to chunk memory text and persist embeddings."""
        chunks = split_text_into_chunks(memory.content)
        # Delete old embeddings for this memory if any
        db.query(MemoryEmbedding).filter(MemoryEmbedding.memory_id == memory.id).delete()

        for idx, chunk_text in enumerate(chunks):
            vector = get_embedding_sync(chunk_text)
            embedding_record = MemoryEmbedding(
                memory_id=memory.id,
                contact_id=contact_id,
                user_id=user_id,
                chunk_text=chunk_text,
                chunk_index=idx,
                embedding=vector,
                embedding_model="text-embedding-3-small"
            )
            db.add(embedding_record)

        db.commit()
        return len(chunks)

    @staticmethod
    def add_memory(
        db: Session,
        user: User,
        contact_id: int,
        memory_in: MemoryCreate
    ) -> MemoryResponse:
        """Add a memory linked to a contact, generate chunks and pgvector embeddings."""
        contact = ContactService.get_contact_by_id(db, user, contact_id)

        memory = ContactMemory(
            user_id=user.id,
            contact_id=contact.id,
            category=memory_in.category,
            title=memory_in.title.strip() if memory_in.title else None,
            content=memory_in.content.strip(),
            emotional_tone=memory_in.emotional_tone,
            importance_score=memory_in.importance_score
        )
        db.add(memory)
        db.commit()
        db.refresh(memory)

        # Generate embeddings
        chunk_count = MemoryService._create_embeddings_for_memory(db, user.id, contact.id, memory)

        resp = MemoryResponse.model_validate(memory)
        resp.chunks_count = chunk_count
        resp.has_embeddings = True
        return resp

    @staticmethod
    def get_memories_for_contact(
        db: Session,
        user: User,
        contact_id: int
    ) -> List[MemoryResponse]:
        """Fetch all memories for a given contact, ensuring user ownership."""
        contact = ContactService.get_contact_by_id(db, user, contact_id)
        memories = db.query(ContactMemory).filter(
            ContactMemory.contact_id == contact.id,
            ContactMemory.user_id == user.id
        ).order_by(ContactMemory.importance_score.desc(), ContactMemory.created_at.desc()).all()

        results = []
        for m in memories:
            chunks_cnt = db.query(MemoryEmbedding).filter(MemoryEmbedding.memory_id == m.id).count()
            resp = MemoryResponse.model_validate(m)
            resp.chunks_count = chunks_cnt
            resp.has_embeddings = chunks_cnt > 0
            results.append(resp)
        return results

    @staticmethod
    def get_memory_by_id(db: Session, user: User, memory_id: int) -> ContactMemory:
        """Fetch a specific memory ensuring ownership."""
        memory = db.query(ContactMemory).filter(
            ContactMemory.id == memory_id,
            ContactMemory.user_id == user.id
        ).first()

        if not memory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Memory with ID {memory_id} not found"
            )
        return memory

    @staticmethod
    def update_memory(
        db: Session,
        user: User,
        memory_id: int,
        memory_in: MemoryUpdate
    ) -> MemoryResponse:
        """Update memory and re-index embeddings if content changed."""
        memory = MemoryService.get_memory_by_id(db, user, memory_id)
        content_changed = memory_in.content is not None and memory_in.content.strip() != memory.content

        update_data = memory_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if value is not None and hasattr(memory, field):
                setattr(memory, field, value)

        db.commit()
        db.refresh(memory)

        if content_changed:
            MemoryService._create_embeddings_for_memory(db, user.id, memory.contact_id, memory)

        chunks_cnt = db.query(MemoryEmbedding).filter(MemoryEmbedding.memory_id == memory.id).count()
        resp = MemoryResponse.model_validate(memory)
        resp.chunks_count = chunks_cnt
        resp.has_embeddings = chunks_cnt > 0
        return resp

    @staticmethod
    def delete_memory(db: Session, user: User, memory_id: int) -> None:
        """Delete memory and cascade embeddings."""
        memory = MemoryService.get_memory_by_id(db, user, memory_id)
        db.delete(memory)
        db.commit()

