import httpx
from typing import Optional, Dict, Any
from app.messaging.base import MessagingAdapter, MessagingResult
from app.config import settings


class WhatsAppCloudAdapter(MessagingAdapter):
    """
    Official WhatsApp Business Cloud API integration via Meta Graph API.
    Endpoint: https://graph.facebook.com/v20.0/{phone_number_id}/messages

    Adheres strictly to Meta's messaging policies:
    - Requires phone_number_id and Meta access token.
    - Sends structured messages to authorized recipients.
    """

    def _get_config(self, credentials: Optional[Dict[str, Any]] = None) -> tuple[Optional[str], Optional[str]]:
        phone_id = credentials.get("phone_number_id") if credentials else None
        token = credentials.get("access_token") if credentials else None
        if not phone_id:
            phone_id = settings.WHATSAPP_PHONE_NUMBER_ID
        if not token:
            token = settings.WHATSAPP_ACCESS_TOKEN
        return phone_id, token

    def verify_credentials(self, credentials: Dict[str, Any]) -> bool:
        phone_id, token = self._get_config(credentials)
        if not phone_id or not token:
            return False
        try:
            with httpx.Client(timeout=10.0) as client:
                headers = {"Authorization": f"Bearer {token}"}
                resp = client.get(f"https://graph.facebook.com/v20.0/{phone_id}", headers=headers)
                return resp.status_code == 200
        except Exception:
            return False

    def send_message(
        self,
        recipient: str,
        message: str,
        credentials: Optional[Dict[str, Any]] = None
    ) -> MessagingResult:
        phone_id, token = self._get_config(credentials)
        if not phone_id or not token:
            return MessagingResult(
                success=False,
                error_message="WhatsApp Cloud API requires phone_number_id and access_token. Personal WhatsApp automation is not supported by Meta's official API."
            )

        # Standardize recipient phone format (E.164 without '+')
        clean_recipient = recipient.replace("+", "").replace(" ", "").replace("-", "")

        url = f"https://graph.facebook.com/v20.0/{phone_id}/messages"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": clean_recipient,
            "type": "text",
            "text": {"preview_url": False, "body": message}
        }

        try:
            with httpx.Client(timeout=15.0) as client:
                response = client.post(url, headers=headers, json=payload)
                data = response.json()

                if response.status_code == 200 and "messages" in data:
                    msg_id = data["messages"][0]["id"]
                    return MessagingResult(
                        success=True,
                        platform_message_id=msg_id,
                        raw_response=data
                    )
                else:
                    err_msg = data.get("error", {}).get("message", f"WhatsApp API returned {response.status_code}")
                    return MessagingResult(
                        success=False,
                        error_message=err_msg,
                        raw_response=data
                    )
        except Exception as exc:
            return MessagingResult(
                success=False,
                error_message=f"Network error calling Meta WhatsApp API: {str(exc)}"
            )

