from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class ContactMemory(Base):
    __tablename__ = "contact_memories"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(50), default="shared_memory", nullable=False)  # shared_memory, hobby, interest, event, preference
    title = Column(String(255), nullable=True)
    content = Column(Text, nullable=False)
    emotional_tone = Column(String(50), nullable=True)  # nostalgic, funny, deep, cheerful
    importance_score = Column(Integer, default=3, nullable=False)  # 1 to 5
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="memories")
    contact = relationship("Contact", back_populates="memories")
    embeddings = relationship("MemoryEmbedding", back_populates="memory", cascade="all, delete-orphan")

