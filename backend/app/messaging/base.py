from abc import ABC, abstractmethod
from typing import Optional, Dict, Any


class MessagingResult:
    def __init__(
        self,
        success: bool,
        platform_message_id: Optional[str] = None,
        error_message: Optional[str] = None,
        raw_response: Optional[Dict[str, Any]] = None,
        is_fallback_copy: bool = False
    ):
        self.success = success
        self.platform_message_id = platform_message_id
        self.error_message = error_message
        self.raw_response = raw_response or {}
        self.is_fallback_copy = is_fallback_copy

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "platform_message_id": self.platform_message_id,
            "error_message": self.error_message,
            "raw_response": self.raw_response,
            "is_fallback_copy": self.is_fallback_copy,
        }


class MessagingAdapter(ABC):
    """Common interface for all official messaging adapters."""

    @abstractmethod
    def send_message(
        self,
        recipient: str,
        message: str,
        credentials: Optional[Dict[str, Any]] = None
    ) -> MessagingResult:
        """
        Send a message to the specified recipient.
        Must only return success=True if the platform officially accepted and confirmed delivery.
        """
        pass

    @abstractmethod
    def verify_credentials(self, credentials: Dict[str, Any]) -> bool:
        """Verify validity of platform credentials with the official API."""
        pass

