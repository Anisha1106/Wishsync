from typing import Dict
from app.messaging.base import MessagingAdapter
from app.messaging.telegram import TelegramAdapter
from app.messaging.whatsapp import WhatsAppCloudAdapter
from app.messaging.instagram import InstagramMessagingAdapter
from app.messaging.mock import MockAdapter


class MessagingFactory:
    _adapters: Dict[str, MessagingAdapter] = {
        "telegram": TelegramAdapter(),
        "whatsapp": WhatsAppCloudAdapter(),
        "instagram": InstagramMessagingAdapter(),
        "mock": MockAdapter(),
    }

    @classmethod
    def get_adapter(cls, platform: str) -> MessagingAdapter:
        """Resolve the appropriate messaging adapter by platform name."""
        clean_name = (platform or "mock").lower().strip()
        if clean_name in cls._adapters:
            return cls._adapters[clean_name]
        # Fallback to mock adapter for manual or unsupported platforms
        return cls._adapters["mock"]

