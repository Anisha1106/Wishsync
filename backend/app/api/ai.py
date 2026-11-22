from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.ai import GenerateWishRequest, GenerateWishResponse
from app.llm.generator import generate_wish

router = APIRouter(prefix="/ai", tags=["Generative AI & RAG"])


@router.post("/generate-message", response_model=GenerateWishResponse)
def generate_message_endpoint(
    request: GenerateWishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Generate a personalized birthday message using custom RAG pipeline
    and vector similarity retrieval across the contact's personal memory bank.
    """
    return generate_wish(db, current_user, request)


@router.post("/regenerate-message", response_model=GenerateWishResponse)
def regenerate_message_endpoint(
    request: GenerateWishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Regenerate a personalized birthday message with updated parameters or custom instructions.
    """
    return generate_wish(db, current_user, request)

