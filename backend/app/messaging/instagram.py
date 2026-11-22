import httpx
from typing import Optional, Dict, Any
from app.messaging.base import MessagingAdapter, MessagingResult
from app.config import settings


class InstagramMessagingAdapter(MessagingAdapter):
    """
    Official Instagram Messaging API integration via Meta Graph API.
    Endpoint: https://graph.facebook.com/v20.0/me/messages

    Meta official requirements:
    - Instagram Professional or Creator account connected to a Facebook Page.
    - Recipient must be an Instagram-scoped User ID (IGSID) within an active messaging thread.
    - Personal user accounts cannot be automated via passwords or scraping.
    """

    def _get_token(self, credentials: Optional[Dict[str, Any]] = None) -> Optional[str]:
        if credentials and credentials.get("page_access_token"):
            return credentials["page_access_token"]
        return settings.INSTAGRAM_PAGE_ACCESS_TOKEN

    def verify_credentials(self, credentials: Dict[str, Any]) -> bool:
        token = self._get_token(credentials)
        if not token:
            return False
        try:
            with httpx.Client(timeout=10.0) as client:
                headers = {"Authorization": f"Bearer {token}"}
                resp = client.get("https://graph.facebook.com/v20.0/me", headers=headers)
                return resp.status_code == 200
        except Exception:
            return False

    def send_message(
        self,
        recipient: str,
        message: str,
        credentials: Optional[Dict[str, Any]] = None
    ) -> MessagingResult:
        token = self._get_token(credentials)
        if not token:
            return MessagingResult(
                success=False,
                error_message="Instagram Messaging API requires a verified Meta Page Access Token with instagram_manage_messages permission."
            )

        url = "https://graph.facebook.com/v20.0/me/messages"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        payload = {
            "recipient": {"id": recipient.strip()},
            "message": {"text": message}
        }

        try:
            with httpx.Client(timeout=15.0) as client:
                response = client.post(url, headers=headers, json=payload)
                data = response.json()

                if response.status_code == 200 and "message_id" in data:
                    return MessagingResult(
                        success=True,
                        platform_message_id=data["message_id"],
                        raw_response=data
                    )
                else:
                    err_msg = data.get("error", {}).get("message", f"Instagram API error {response.status_code}")
                    return MessagingResult(
                        success=False,
                        error_message=err_msg,
                        raw_response=data
                    )
        except Exception as exc:
            return MessagingResult(
                success=False,
                error_message=f"Network error calling Meta Instagram API: {str(exc)}"
            )

