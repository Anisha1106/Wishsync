import json
import numpy as np
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.models.embedding import MemoryEmbedding
from app.models.memory import ContactMemory
from app.llm.embeddings import get_embedding_sync
from app.config import settings


class RetrievedMemoryChunk:
    def __init__(
        self,
        chunk_id: int,
        memory_id: int,
        contact_id: int,
        chunk_text: str,
        category: str,
        title: str,
        emotional_tone: str,
        similarity_score: float
    ):
        self.chunk_id = chunk_id
        self.memory_id = memory_id
        self.contact_id = contact_id
        self.chunk_text = chunk_text
        self.category = category
        self.title = title
        self.emotional_tone = emotional_tone
        self.similarity_score = round(similarity_score, 4)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "chunk_id": self.chunk_id,
            "memory_id": self.memory_id,
            "contact_id": self.contact_id,
            "chunk_text": self.chunk_text,
            "category": self.category,
            "title": self.title,
            "emotional_tone": self.emotional_tone,
            "similarity_score": self.similarity_score
        }


def retrieve_relevant_memories(
    db: Session,
    user_id: int,
    contact_id: int,
    query_text: str,
    top_k: int = 3
) -> List[RetrievedMemoryChunk]:
    """
    Execute vector similarity search across memories belonging EXCLUSIVELY
    to the specified user and contact.

    In PostgreSQL:
        Uses pgvector cosine distance operator `<=>`.
    In SQLite / fallback:
        Loads vectors for this contact and computes cosine similarity in Python using NumPy.
    """
    query_vector = get_embedding_sync(query_text)
    dialect_name = db.bind.dialect.name if db.bind else "postgresql"

    # PostgreSQL with pgvector native execution
    if dialect_name == "postgresql":
        try:
            # pgvector cosine distance: embedding <=> '[v1, v2, ...]'
            # Cosine similarity = 1 - cosine_distance
            vector_str = "[" + ",".join(str(f) for f in query_vector) + "]"
            sql = text("""
                SELECT 
                    e.id as chunk_id,
                    e.memory_id,
                    e.contact_id,
                    e.chunk_text,
                    m.category,
                    m.title,
                    m.emotional_tone,
                    1 - (e.embedding <=> :qvec) as similarity
                FROM memory_embeddings e
                JOIN contact_memories m ON e.memory_id = m.id
                WHERE e.user_id = :uid AND e.contact_id = :cid
                ORDER BY e.embedding <=> :qvec ASC
                LIMIT :k
            """)
            result = db.execute(sql, {"qvec": vector_str, "uid": user_id, "cid": contact_id, "k": top_k}).fetchall()

            chunks: List[RetrievedMemoryChunk] = []
            for row in result:
                chunks.append(RetrievedMemoryChunk(
                    chunk_id=row.chunk_id,
                    memory_id=row.memory_id,
                    contact_id=row.contact_id,
                    chunk_text=row.chunk_text,
                    category=row.category or "general",
                    title=row.title or "",
                    emotional_tone=row.emotional_tone or "neutral",
                    similarity_score=float(row.similarity)
                ))
            return chunks
        except Exception:
            # Fall back to Python numpy similarity calculation if needed
            pass

    # Python numpy in-memory cosine similarity (used in SQLite unit tests or fallback)
    embeddings = (
        db.query(MemoryEmbedding, ContactMemory)
        .join(ContactMemory, MemoryEmbedding.memory_id == ContactMemory.id)
        .filter(
            MemoryEmbedding.user_id == user_id,
            MemoryEmbedding.contact_id == contact_id
        )
        .all()
    )

    if not embeddings:
        return []

    q_vec = np.array(query_vector, dtype=np.float32)
    q_norm = np.linalg.norm(q_vec)
    if q_norm == 0:
        q_norm = 1.0

    scored_chunks: List[Tuple[float, RetrievedMemoryChunk]] = []

    for emb, mem in embeddings:
        raw_vec = emb.embedding
        if isinstance(raw_vec, str):
            try:
                raw_vec = json.loads(raw_vec)
            except Exception:
                continue

        vec = np.array(raw_vec, dtype=np.float32)
        v_norm = np.linalg.norm(vec)
        if v_norm == 0:
            v_norm = 1.0

        cosine_sim = float(np.dot(q_vec, vec) / (q_norm * v_norm))

        chunk_obj = RetrievedMemoryChunk(
            chunk_id=emb.id,
            memory_id=emb.memory_id,
            contact_id=emb.contact_id,
            chunk_text=emb.chunk_text,
            category=mem.category or "general",
            title=mem.title or "",
            emotional_tone=mem.emotional_tone or "neutral",
            similarity_score=cosine_sim
        )
        scored_chunks.append((cosine_sim, chunk_obj))

    # Sort descending by similarity
    scored_chunks.sort(key=lambda x: x[0], reverse=True)
    return [chunk for _, chunk in scored_chunks[:top_k]]

