from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session

from app.models.contact import Contact
from app.models.user import User
from app.rag.retriever import retrieve_relevant_memories, RetrievedMemoryChunk
from app.config import settings


class RAGContext:
    def __init__(
        self,
        contact: Contact,
        retrieved_chunks: List[RetrievedMemoryChunk],
        query: str
    ):
        self.contact = contact
        self.retrieved_chunks = retrieved_chunks
        self.query = query

    @property
    def source_memory_ids(self) -> List[int]:
        """Unique memory IDs referenced in this context."""
        ids = []
        for c in self.retrieved_chunks:
            if c.memory_id not in ids:
                ids.append(c.memory_id)
        return ids

    def format_context_for_prompt(self) -> str:
        """Format retrieved memories into a clear, unpolluted context block for the LLM."""
        if not self.retrieved_chunks:
            return "No prior personal memories or shared notes are recorded for this contact."

        formatted_lines = []
        for i, chunk in enumerate(self.retrieved_chunks, start=1):
            category_tag = f"[{chunk.category.upper()}]"
            tone_tag = f"(Tone: {chunk.emotional_tone})" if chunk.emotional_tone else ""
            title_tag = f" - {chunk.title}" if chunk.title else ""
            formatted_lines.append(
                f"{i}. {category_tag}{title_tag} {tone_tag}\n   \"{chunk.chunk_text}\" (relevance: {chunk.similarity_score})"
            )
        return "\n\n".join(formatted_lines)


def build_rag_context(
    db: Session,
    user: User,
    contact: Contact,
    tone: str = "friendly",
    top_k: int = None
) -> RAGContext:
    """
    Execute retrieval and construct the verified RAG context for birthday wish generation.
    """
    if top_k is None:
        top_k = settings.RAG_TOP_K

    # Formulate retrieval query based on contact attributes, relationship, and desired tone
    query = f"birthday memories shared moments {contact.relationship_type} {contact.first_name} {tone} interests hobbies"

    chunks = retrieve_relevant_memories(
        db=db,
        user_id=user.id,
        contact_id=contact.id,
        query_text=query,
        top_k=top_k
    )

    return RAGContext(contact=contact, retrieved_chunks=chunks, query=query)

