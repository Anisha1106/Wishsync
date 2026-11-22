from fastapi import status
from app.messaging.factory import MessagingFactory
from app.messaging.mock import MockAdapter
from app.messaging.telegram import TelegramAdapter
from app.messaging.whatsapp import WhatsAppCloudAdapter
from app.messaging.instagram import InstagramMessagingAdapter


def test_messaging_factory_and_mock_adapter():
    mock_adapter = MessagingFactory.get_adapter("mock")
    assert isinstance(mock_adapter, MockAdapter)
    assert mock_adapter.verify_credentials({}) is True

    result = mock_adapter.send_message(recipient="test_user", message="Happy Birthday!")
    assert result.success is True
    assert result.platform_message_id.startswith("mock_")
    assert result.raw_response["status"] == "delivered"


def test_telegram_adapter_error_handling():
    tg_adapter = MessagingFactory.get_adapter("telegram")
    assert isinstance(tg_adapter, TelegramAdapter)

    # Without token
    res = tg_adapter.send_message(recipient="12345", message="Test", credentials={})
    assert res.success is False
    assert "Telegram Bot Token is not configured" in res.error_message


def test_whatsapp_adapter_error_handling():
    wa_adapter = MessagingFactory.get_adapter("whatsapp")
    assert isinstance(wa_adapter, WhatsAppCloudAdapter)

    # Without credentials
    res = wa_adapter.send_message(recipient="+123456789", message="Test", credentials={})
    assert res.success is False
    assert "WhatsApp Cloud API requires phone_number_id and access_token" in res.error_message


def test_instagram_adapter_error_handling():
    ig_adapter = MessagingFactory.get_adapter("instagram")
    assert isinstance(ig_adapter, InstagramMessagingAdapter)

    # Without token
    res = ig_adapter.send_message(recipient="ig_user_123", message="Test", credentials={})
    assert res.success is False
    assert "Instagram Messaging API requires" in res.error_message


def test_send_now_and_dashboard_stats(client, auth_headers):
    # 1. Create contact with mock platform
    c_res = client.post("/api/contacts", json={
        "first_name": "Tony",
        "last_name": "Stark",
        "birth_date": "1970-05-29",
        "recipient_identifier": "@ironman",
        "preferred_platform": "mock"
    }, headers=auth_headers)
    contact_id = c_res.json()["id"]

    # 2. Schedule message
    m_res = client.post("/api/messages/schedule", json={
        "contact_id": contact_id,
        "content": "Happy Birthday Tony Stark! Love you 3000.",
        "tone": "emotional"
    }, headers=auth_headers)
    msg_id = m_res.json()["id"]

    # 3. Trigger immediate send
    send_res = client.post(f"/api/messages/{msg_id}/send-now", headers=auth_headers)
    assert send_res.status_code == status.HTTP_200_OK
    assert send_res.json()["status"] == "sent"

    # 4. Check dashboard stats
    dash_res = client.get("/api/dashboard/stats", headers=auth_headers)
    assert dash_res.status_code == status.HTTP_200_OK
    dash_data = dash_res.json()
    assert dash_data["total_contacts"] >= 1
    assert dash_data["sent_messages_count"] >= 1
    assert len(dash_data["recent_logs"]) >= 1

