import hashlib
import numpy as np
import httpx
from typing import List
from app.config import settings


def generate_fallback_embedding(text: str, dimension: int = 1536) -> List[float]:
    """
    Deterministic pseudo-semantic embedding generator used when OPENAI_API_KEY
    is not configured or when running offline unit tests.
    
    Generates a normalized L2 unit vector of specified dimension using hash projection
    and character n-gram distribution to maintain stable cosine similarities.
    """
    cleaned = text.lower().strip()
    # Compute base seed from text hash
    h = hashlib.sha256(cleaned.encode("utf-8")).digest()
    seed = int.from_bytes(h[:4], "big")
    rng = np.random.default_rng(seed)

    # Initial random projection
    vec = rng.standard_normal(dimension)

    # Inject word/n-gram features so semantically overlapping texts share positive dot product
    words = cleaned.split()
    for word in words:
        w_hash = int.from_bytes(hashlib.md5(word.encode("utf-8")).digest()[:4], "big")
        idx = w_hash % dimension
        vec[idx] += 2.0

    # L2 normalize
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec.tolist()


async def get_embedding_async(text: str) -> List[float]:
    """
    Generate an embedding vector for a given text chunk using OpenAI Embeddings API
    or falling back to deterministic local embedding generator.
    """
    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("sk-placeholder") or settings.ENVIRONMENT == "testing":
        return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)

    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "input": text,
        "model": settings.EMBEDDING_MODEL,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{settings.OPENAI_BASE_URL.rstrip('/')}/embeddings",
                headers=headers,
                json=payload
            )
            if response.status_code == 200:
                data = response.json()
                return data["data"][0]["embedding"]
            else:
                # Fallback gracefully if API quota exceeded or error
                return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)
    except Exception:
        return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)


def get_embedding_sync(text: str) -> List[float]:
    """Synchronous version of get_embedding for background workers and sync services."""
    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("sk-placeholder") or settings.ENVIRONMENT == "testing":
        return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)

    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "input": text,
        "model": settings.EMBEDDING_MODEL,
    }

    try:
        with httpx.Client(timeout=15.0) as client:
            response = client.post(
                f"{settings.OPENAI_BASE_URL.rstrip('/')}/embeddings",
                headers=headers,
                json=payload
            )
            if response.status_code == 200:
                data = response.json()
                return data["data"][0]["embedding"]
            else:
                return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)
    except Exception:
        return generate_fallback_embedding(text, settings.EMBEDDING_DIMENSION)

