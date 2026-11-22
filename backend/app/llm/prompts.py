from typing import Dict

SYSTEM_PROMPT = """You are WishSync AI, an expert at writing genuine, heartfelt, and memorable personalized birthday wishes.

CRITICAL INSTRUCTIONS:
1. Grounding & Truthfulness: You MUST ONLY reference facts, hobbies, or events explicitly stated in the Provided Memories. NEVER hallucinate, invent fake memories, or assume outside facts.
2. If no memories are provided, write a warm, personalized greeting relying strictly on their name, relationship, and tone.
3. Natural integration: Seamlessly integrate 1-2 memory highlights so it reads like an authentic message from a close friend or colleague, not a robotic list.
4. Output format: Return ONLY the final birthday message ready to be sent. Do not include intros like "Here is your message:", quotes, or markdown explanations.
"""

TONE_GUIDELINES: Dict[str, str] = {
    "funny": "Tone: Playful, witty, and humorous. Light teasing and energetic laughs, keeping it affectionate.",
    "emotional": "Tone: Deeply touching, heartfelt, and sincere. Express gratitude for their presence in your life and celebrate who they are.",
    "friendly": "Tone: Warm, cheerful, upbeat, and genuinely enthusiastic for their special day.",
    "casual": "Tone: Chill, relaxed, and conversational. Like a great text message between good friends.",
    "professional": "Tone: Respectful, cordial, and elegant. Wishing them continuous success, happiness, and prosperity."
}

LENGTH_GUIDELINES: Dict[str, str] = {
    "short": "Length: Short and punchy (1 to 2 impactful sentences, ideal for instant messaging).",
    "long": "Length: Expressive and thoughtful (2 rich paragraphs that warmly reflect on shared moments)."
}


def build_generation_prompt(
    recipient_name: str,
    relationship: str,
    tone: str,
    length_preference: str,
    context_text: str,
    custom_instructions: str = None
) -> str:
    """Build the final user prompt passed to the LLM."""
    tone_desc = TONE_GUIDELINES.get(tone.lower(), TONE_GUIDELINES["friendly"])
    length_desc = LENGTH_GUIDELINES.get(length_preference.lower(), LENGTH_GUIDELINES["short"])

    prompt = f"""Write a personalized birthday wish for:
Recipient: {recipient_name}
Relationship: {relationship}
{tone_desc}
{length_desc}

Provided Memories & Context (RAG Retrieved):
{context_text}
"""
    if custom_instructions and custom_instructions.strip():
        prompt += f"\nAdditional User Customization:\n{custom_instructions.strip()}\n"

    prompt += "\nFinal Birthday Message:"
    return prompt

