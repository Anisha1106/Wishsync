import json
from typing import Generator
from sqlalchemy import create_engine, Text
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from sqlalchemy.types import TypeDecorator
from pgvector.sqlalchemy import Vector

from app.config import settings

# Database Engine
# connect_args={"check_same_thread": False} only needed if sqlite
connect_args = {}
if "sqlite" in settings.DATABASE_URL:
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


class CompatibleVector(TypeDecorator):
    """
    SQLAlchemy type decorator that uses pgvector's Vector in PostgreSQL,
    and falls back to JSON-serialized Text for dialects like SQLite in testing.
    """
    impl = Vector
    cache_ok = True

    def __init__(self, dim: int = 1536, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.dim = dim

    def load_dialect_impl(self, dialect):
        if dialect.name == "sqlite":
            return dialect.type_descriptor(Text())
        return dialect.type_descriptor(Vector(self.dim))

    def process_bind_param(self, value, dialect):
        if dialect.name == "sqlite":
            if value is None:
                return None
            if isinstance(value, list):
                return json.dumps(value)
            return str(value)
        return value

    def process_result_value(self, value, dialect):
        if dialect.name == "sqlite":
            if value is None:
                return None
            if isinstance(value, str):
                try:
                    return json.loads(value)
                except Exception:
                    return value
        return value


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency for database sessions."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

