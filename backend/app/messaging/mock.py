import uuid
import datetime
from typing import Optional, Dict, Any
from app.messaging.base import MessagingAdapter, MessagingResult


class MockAdapter(MessagingAdapter):
    """
    High-fidelity Mock adapter for local testing, offline demonstrations, and staging.
    Always records verified mock transmission logs without requiring external credentials.
    """

    def verify_credentials(self, credentials: Dict[str, Any]) -> bool:
        return True

    def send_message(
        self,
        recipient: str,
        message: str,
        credentials: Optional[Dict[str, Any]] = None
    ) -> MessagingResult:
        # Generate simulated platform message ID
        simulated_id = f"mock_{uuid.uuid4().hex[:12]}"
        timestamp = datetime.datetime.now(datetime.timezone.utc).isoformat()

        return MessagingResult(
            success=True,
            platform_message_id=simulated_id,
            raw_response={
                "status": "delivered",
                "recipient": recipient,
                "message_length": len(message),
                "timestamp": timestamp,
                "note": "Delivered successfully via WishSync Sandbox Mock Adapter"
            }
        )

