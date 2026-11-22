from fastapi import status
from datetime import date


def test_create_and_get_contact(client, auth_headers):
    payload = {
        "first_name": "Sarah",
        "last_name": "Connor",
        "birth_date": "1995-10-15",
        "preferred_platform": "telegram",
        "recipient_identifier": "@sarah_c",
        "timezone": "America/New_York",
        "relationship_type": "Friend",
        "preferred_tone": "friendly",
        "custom_notes": "Loves sci-fi movies"
    }
    response = client.post("/api/contacts", json=payload, headers=auth_headers)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["first_name"] == "Sarah"
    assert data["full_name"] == "Sarah Connor"
    assert data["preferred_platform"] == "telegram"
    assert data["days_until_birthday"] is not None
    contact_id = data["id"]

    # Get contact by ID
    get_res = client.get(f"/api/contacts/{contact_id}", headers=auth_headers)
    assert get_res.status_code == status.HTTP_200_OK
    assert get_res.json()["id"] == contact_id


def test_contacts_user_isolation(client, auth_headers, other_auth_headers):
    # User 1 creates contact
    payload = {
        "first_name": "John",
        "last_name": "Doe",
        "birth_date": "1990-05-20",
        "recipient_identifier": "+1234567890",
        "preferred_platform": "whatsapp"
    }
    create_res = client.post("/api/contacts", json=payload, headers=auth_headers)
    assert create_res.status_code == status.HTTP_201_CREATED
    contact_id = create_res.json()["id"]

    # User 2 attempts to get User 1's contact -> should get 404
    get_res = client.get(f"/api/contacts/{contact_id}", headers=other_auth_headers)
    assert get_res.status_code == status.HTTP_404_NOT_FOUND

    # User 2 lists contacts -> should not see User 1's contact
    list_res = client.get("/api/contacts", headers=other_auth_headers)
    assert list_res.status_code == status.HTTP_200_OK
    assert len(list_res.json()) == 0


def test_update_and_delete_contact(client, auth_headers):
    create_res = client.post("/api/contacts", json={
        "first_name": "Dave",
        "birth_date": "1988-12-01",
        "recipient_identifier": "@dave"
    }, headers=auth_headers)
    contact_id = create_res.json()["id"]

    # Update contact
    update_res = client.put(f"/api/contacts/{contact_id}", json={
        "first_name": "David",
        "preferred_tone": "funny"
    }, headers=auth_headers)
    assert update_res.status_code == status.HTTP_200_OK
    assert update_res.json()["first_name"] == "David"
    assert update_res.json()["preferred_tone"] == "funny"

    # Delete contact
    del_res = client.delete(f"/api/contacts/{contact_id}", headers=auth_headers)
    assert del_res.status_code == status.HTTP_204_NO_CONTENT

    # Verify deleted
    get_del = client.get(f"/api/contacts/{contact_id}", headers=auth_headers)
    assert get_del.status_code == status.HTTP_404_NOT_FOUND

