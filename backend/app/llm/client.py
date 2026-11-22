import random
import httpx
from typing import Dict, Any, Optional
from app.config import settings
from app.llm.prompts import SYSTEM_PROMPT


def generate_template_fallback_wish(
    recipient_name: str,
    relationship: str,
    tone: str,
    length: str,
    retrieved_memory_titles: list = None
) -> str:
    """
    High quality fallback template generator used when OPENAI_API_KEY is not configured
    or during offline testing. Ensures the platform is always 100% operational.
    """
    mem_detail = ""
    if retrieved_memory_titles and len(retrieved_memory_titles) > 0:
        first_mem = retrieved_memory_titles[0]
        if tone == "funny":
            mem_detail = f" Still can't forget our adventures with {first_mem}! 😂"
        elif tone == "emotional":
            mem_detail = f" Cherishing every moment we shared, especially {first_mem}."
        elif tone == "professional":
            mem_detail = f" It has been a true pleasure collaborating with you on {first_mem}."
        else:
            mem_detail = f" Fondly remembering {first_mem} today!"

    templates = {
        "funny": [
            f"Happy Birthday, {recipient_name}! Another year older, wiser, and remarkably still tolerating me.{mem_detail} Have an absolute blast celebrating today! 🎂🎉",
            f"Happy Birthday to my favorite {relationship.lower()}, {recipient_name}! Don't worry about the candles—they just mean more light for the party.{mem_detail} Cheers to another wild year ahead!",
        ],
        "emotional": [
            f"Happy Birthday, {recipient_name}. Having you as my {relationship.lower()} has brought so much warmth, joy, and perspective into my life.{mem_detail} Wishing you a year as extraordinary as you are. ❤️",
            f"Wishing the happiest of birthdays to you, {recipient_name}. Through every season, your presence has been a gift I cherish deeply.{mem_detail} May this new year surround you with all the peace and love you deserve.",
        ],
        "friendly": [
            f"Happy Birthday, {recipient_name}! Wishing you a fabulous day filled with laughter, good vibes, and everything you love.{mem_detail} Cheers to an amazing year ahead! 🥳🎈",
            f"Hey {recipient_name}, happiest birthday! Hope your day is as bright and wonderful as you are.{mem_detail} Let's celebrate soon!",
        ],
        "casual": [
            f"Happy Birthday {recipient_name}! Hope you have an awesome day with great food and great company.{mem_detail} Enjoy every moment!",
            f"Happy B'day {recipient_name}! Wishing you tons of joy, chill vibes, and a fantastic year ahead.{mem_detail}",
        ],
        "professional": [
            f"Dear {recipient_name}, wishing you a very Happy Birthday! May this upcoming year bring you continued success, good health, and fulfilling milestones.{mem_detail} Best regards.",
            f"Warmest birthday wishes, {recipient_name}. It is an absolute privilege working alongside you.{mem_detail} Wishing you another year of outstanding accomplishments and happiness.",
        ]
    }

    options = templates.get(tone.lower(), templates["friendly"])
    selected = random.choice(options)

    if length == "long":
        selected += f"\n\nHere's to celebrating who you are and making many more unforgettable memories together in the year to come. Cheers!"

    return selected


async def call_llm_api(prompt: str, system_prompt: str = SYSTEM_PROMPT) -> str:
    """
    Call OpenAI-compatible chat completion endpoint.
    """
    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("sk-placeholder") or settings.ENVIRONMENT == "testing":
        return ""

    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 450,
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{settings.OPENAI_BASE_URL.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload
            )
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
            else:
                return ""
    except Exception:
        return ""


def call_llm_sync(prompt: str, system_prompt: str = SYSTEM_PROMPT) -> str:
    """Synchronous version for background tasks and worker execution."""
    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("sk-placeholder") or settings.ENVIRONMENT == "testing":
        return ""

    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 450,
    }

    try:
        with httpx.Client(timeout=25.0) as client:
            resp = client.post(
                f"{settings.OPENAI_BASE_URL.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload
            )
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
            else:
                return ""
    except Exception:
        return ""

