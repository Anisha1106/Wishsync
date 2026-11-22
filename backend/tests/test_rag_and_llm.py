from fastapi import status
from app.rag.chunker import split_text_into_chunks
from app.llm.embeddings import generate_fallback_embedding


def test_chunking_short_and_long_text():
    short_text = "Alice loves baking sourdough bread on Sunday mornings."
    chunks = split_text_into_chunks(short_text, max_chunk_size=100)
    assert len(chunks) == 1
    assert chunks[0] == short_text

    long_text = (
        "Alice and I traveled across Europe in the summer of 2022. "
        "We visited Rome, Florence, Venice, and Paris. "
        "In Rome, we ate pistachio gelato near the Spanish Steps. "
        "In Florence, we waited three hours in line to see Michelangelo's David. "
        "It was one of the most memorable trips of our college years."
    )
    chunks_long = split_text_into_chunks(long_text, max_chunk_size=120, overlap=30)
    assert len(chunks_long) >= 2


def test_embedding_generation_shape():
    vec = generate_fallback_embedding("Testing vector embedding dimensions", dimension=1536)
    assert len(vec) == 1536
    # Unit vector magnitude check
    import numpy as np
    mag = np.linalg.norm(vec)
    assert abs(mag - 1.0) < 1e-4


def test_ai_generate_message_with_memories(client, auth_headers):
    # 1. Create Contact
    contact_res = client.post("/api/contacts", json={
        "first_name": "Maya",
        "last_name": "Lin",
        "birth_date": "1997-03-14",
        "recipient_identifier": "@mayalin",
        "relationship_type": "Best Friend",
        "preferred_tone": "funny"
    }, headers=auth_headers)
    contact_id = contact_res.json()["id"]

    # 2. Add personal memories
    client.post(f"/api/contacts/{contact_id}/memories", json={
        "category": "shared_memory",
        "title": "Camping in Yosemite",
        "content": "We got lost on the mist trail and survived on peanut butter cups.",
        "emotional_tone": "funny",
        "importance_score": 5
    }, headers=auth_headers)

    client.post(f"/api/contacts/{contact_id}/memories", json={
        "category": "hobby",
        "title": "Guitar jamming",
        "content": "Plays acoustic guitar and loves indie folk music.",
        "emotional_tone": "cheerful",
        "importance_score": 4
    }, headers=auth_headers)

    # 3. Generate birthday wish via RAG
    ai_res = client.post("/api/ai/generate-message", json={
        "contact_id": contact_id,
        "tone": "funny",
        "length": "short"
    }, headers=auth_headers)
    assert ai_res.status_code == status.HTTP_200_OK
    data = ai_res.json()

    assert data["recipient_name"] == "Maya Lin"
    assert data["relationship"] == "Best Friend"
    assert data["tone"] == "funny"
    assert len(data["generated_message"]) > 10
    assert len(data["retrieved_memories"]) > 0
    assert len(data["source_memory_ids"]) > 0
    assert "prompt_preview" in data


def test_ai_generate_message_without_memories(client, auth_headers):
    # Contact with no memories added
    c_res = client.post("/api/contacts", json={
        "first_name": "Dr. Watson",
        "birth_date": "1980-07-07",
        "recipient_identifier": "+4471234567",
        "relationship_type": "Colleague",
        "preferred_tone": "professional"
    }, headers=auth_headers)
    contact_id = c_res.json()["id"]

    ai_res = client.post("/api/ai/generate-message", json={
        "contact_id": contact_id,
        "tone": "professional",
        "length": "long"
    }, headers=auth_headers)
    assert ai_res.status_code == status.HTTP_200_OK
    data = ai_res.json()
    assert "Watson" in data["generated_message"]
    assert data["tone"] == "professional"
    assert len(data["retrieved_memories"]) == 0

