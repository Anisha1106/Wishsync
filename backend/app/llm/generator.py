from sqlalchemy.orm import Session
from app.models.user import User
from app.services.contact_service import ContactService
from app.schemas.ai import GenerateWishRequest, GenerateWishResponse
from app.rag.pipeline import build_rag_context
from app.llm.prompts import build_generation_prompt
from app.llm.client import call_llm_sync, generate_template_fallback_wish


def generate_wish(
    db: Session,
    user: User,
    request: GenerateWishRequest
) -> GenerateWishResponse:
    """
    End-to-end custom RAG pipeline:
    1. Verify user ownership of the contact.
    2. Retrieve top-k semantically relevant memories via pgvector similarity search.
    3. Construct unpolluted RAG context.
    4. Compile tailored generation prompt with tone and length parameters.
    5. Query LLM (or execute template fallback if offline/no API key).
    6. Return response with full audit trail of source memories and relevance scores.
    """
    contact = ContactService.get_contact_by_id(db, user, request.contact_id)
    tone = request.tone or contact.preferred_tone or "friendly"
    length = request.length or "short"

    # 1. RAG retrieval
    rag_context = build_rag_context(
        db=db,
        user=user,
        contact=contact,
        tone=tone
    )

    formatted_context = rag_context.format_context_for_prompt()

    # 2. Prompt construction
    prompt = build_generation_prompt(
        recipient_name=contact.full_name,
        relationship=contact.relationship_type,
        tone=tone,
        length_preference=length,
        context_text=formatted_context,
        custom_instructions=request.custom_instructions
    )

    # 3. LLM generation
    llm_output = call_llm_sync(prompt)
    is_fallback = False

    if not llm_output or not llm_output.strip():
        # Fallback to high-quality template generator
        memory_titles = [c.title for c in rag_context.retrieved_chunks if c.title]
        llm_output = generate_template_fallback_wish(
            recipient_name=contact.first_name,
            relationship=contact.relationship_type,
            tone=tone,
            length=length,
            retrieved_memory_titles=memory_titles
        )
        is_fallback = True

    return GenerateWishResponse(
        generated_message=llm_output.strip(),
        recipient_name=contact.full_name,
        relationship=contact.relationship_type,
        tone=tone,
        length=length,
        retrieved_memories=[c.to_dict() for c in rag_context.retrieved_chunks],
        source_memory_ids=rag_context.source_memory_ids,
        is_fallback=is_fallback,
        prompt_preview=prompt
    )

