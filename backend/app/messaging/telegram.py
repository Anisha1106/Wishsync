import httpx
from typing import Optional, Dict, Any
from app.messaging.base import MessagingAdapter, MessagingResult
from app.config import settings


class TelegramAdapter(MessagingAdapter):
    """
    Official Telegram Bot API integration.
    Uses Telegram's HTTP API: https://api.telegram.org/bot<token>/sendMessage
    """

    def _get_token(self, credentials: Optional[Dict[str, Any]] = None) -> Optional[str]:
        if credentials and credentials.get("bot_token"):
            return credentials["bot_token"]
        return settings.TELEGRAM_BOT_TOKEN

    def verify_credentials(self, credentials: Dict[str, Any]) -> bool:
        token = self._get_token(credentials)
        if not token:
            return False
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.get(f"https://api.telegram.org/bot{token}/getMe")
                if resp.status_code == 200:
                    data = resp.json()
                    return data.get("ok", False)
                return False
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
                error_message="Telegram Bot Token is not configured. Connect your bot in Integrations or set TELEGRAM_BOT_TOKEN."
            )

        # recipient must be numeric chat_id or @username
        chat_id = recipient.strip()
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        payload = {
            "chat_id": chat_id,
            "text": message,
            "parse_mode": "HTML"
        }

        try:
            with httpx.Client(timeout=15.0) as client:
                response = client.post(url, json=payload)
                data = response.json()

                if response.status_code == 200 and data.get("ok"):
                    msg_id = str(data.get("result", {}).get("message_id", ""))
                    return MessagingResult(
                        success=True,
                        platform_message_id=msg_id,
                        raw_response=data
                    )
                else:
                    err_desc = data.get("description", f"Telegram API error {response.status_code}")
                    return MessagingResult(
                        success=False,
                        error_message=err_desc,
                        raw_response=data
                    )
        except Exception as exc:
            return MessagingResult(
                success=False,
                error_message=f"Network error communicating with Telegram API: {str(exc)}"
            )

