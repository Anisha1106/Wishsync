from fastapi import status


def test_add_and_list_memories(client, auth_headers):
    # 1. Create a contact
    contact_res = client.post("/api/contacts", json={
        "first_name": "Marcus",
        "last_name": "Aurelius",
        "birth_date": "1992-04-26",
        "recipient_identifier": "@marcus",
        "relationship_type": "Friend"
    }, headers=auth_headers)
    assert contact_res.status_code == status.HTTP_201_CREATED
    contact_id = contact_res.json()["id"]

    # 2. Add a memory
    memory_payload = {
        "category": "shared_memory",
        "title": "Trip to Rome",
        "content": "We had gelato near the Colosseum and talked about stoic philosophy for hours until sunset.",
        "emotional_tone": "nostalgic",
        "importance_score": 5
    }
    mem_res = client.post(f"/api/contacts/{contact_id}/memories", json=memory_payload, headers=auth_headers)
    assert mem_res.status_code == status.HTTP_201_CREATED
    mem_data = mem_res.json()
    assert mem_data["title"] == "Trip to Rome"
    assert mem_data["has_embeddings"] is True
    assert mem_data["chunks_count"] >= 1
    memory_id = mem_data["id"]

    # 3. List memories for contact
    list_res = client.get(f"/api/contacts/{contact_id}/memories", headers=auth_headers)
    assert list_res.status_code == status.HTTP_200_OK
    memories = list_res.json()
    assert len(memories) == 1
    assert memories[0]["id"] == memory_id


def test_memory_user_isolation(client, auth_headers, other_auth_headers):
    # User 1 creates contact and memory
    c_res = client.post("/api/contacts", json={
        "first_name": "Elena",
        "birth_date": "1994-08-12",
        "recipient_identifier": "@elena"
    }, headers=auth_headers)
    contact_id = c_res.json()["id"]

    m_res = client.post(f"/api/contacts/{contact_id}/memories", json={
        "category": "interest",
        "content": "Loves hiking in Yosemite and photography."
    }, headers=auth_headers)
    memory_id = m_res.json()["id"]

    # User 2 tries to access User 1's memory
    get_res = client.get(f"/api/memories/{memory_id}", headers=other_auth_headers)
    assert get_res.status_code == status.HTTP_404_NOT_FOUND

    # User 2 tries to add memory to User 1's contact
    hack_res = client.post(f"/api/contacts/{contact_id}/memories", json={
        "content": "Sneaky unauthorized memory"
    }, headers=other_auth_headers)
    assert hack_res.status_code == status.HTTP_404_NOT_FOUND

