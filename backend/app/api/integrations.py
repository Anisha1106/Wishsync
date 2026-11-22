import json
from datetime import datetime, timezone
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.integration import PlatformConnection
from app.schemas.integration import PlatformConnectRequest, PlatformStatusResponse
from app.messaging.factory import MessagingFactory

router = APIRouter(prefix="/integrations", tags=["Platform Integrations"])

PLATFORM_INFO = {
    "telegram": "Official Telegram Bot API (requires bot_token created via @BotFather). Fully automated.",
    "whatsapp": "Meta WhatsApp Business Cloud API (requires phone_number_id & access_token). Personal WhatsApp accounts cannot be automated via passwords or scraping.",
    "instagram": "Meta Instagram Messaging Graph API (requires connected Page Access Token and recipient IGSID).",
    "mock": "WishSync Sandbox Mock Adapter (Simulates instant delivery logs for testing and demo).",
}


@router.get("", response_model=List[PlatformStatusResponse])
def list_integrations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all supported messaging platforms and the user's connection status."""
    user_conns = db.query(PlatformConnection).filter(
        PlatformConnection.user_id == current_user.id
    ).all()
    conn_map = {c.platform: c for c in user_conns}

    results = []
    for platform, info in PLATFORM_INFO.items():
        conn = conn_map.get(platform)
        details = None
        if conn and conn.account_details:
            try:
                details = json.loads(conn.account_details)
            except Exception:
                details = {"raw": conn.account_details}

        results.append(PlatformStatusResponse(
            platform=platform,
            is_connected=conn is not None and conn.is_active,
            is_active=conn.is_active if conn else (platform == "mock"),
            account_details=details,
            verified_at=conn.verified_at if conn else None,
            official_api_info=info
        ))
    return results


@router.post("/{platform}/connect", response_model=PlatformStatusResponse)
def connect_platform(
    platform: str,
    connect_req: PlatformConnectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Connect and verify an official platform API credential.
    Validates token directly with the official platform before saving.
    """
    clean_platform = platform.lower().strip()
    if clean_platform not in PLATFORM_INFO:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unsupported platform: {platform}")

    adapter = MessagingFactory.get_adapter(clean_platform)
    is_valid = adapter.verify_credentials(connect_req.credentials)

    if not is_valid and clean_platform != "mock":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Verification failed: credentials could not be authenticated with {platform.title()} official API"
        )

    existing = db.query(PlatformConnection).filter(
        PlatformConnection.user_id == current_user.id,
        PlatformConnection.platform == clean_platform
    ).first()

    account_meta = {"connected_at": datetime.now(timezone.utc).isoformat()}
    if clean_platform == "telegram" and "bot_token" in connect_req.credentials:
        account_meta["token_prefix"] = connect_req.credentials["bot_token"][:8] + "..."
    elif clean_platform == "whatsapp":
        account_meta["phone_number_id"] = connect_req.credentials.get("phone_number_id", "")

    if existing:
        existing.credentials_encrypted = json.dumps(connect_req.credentials)
        existing.is_active = True
        existing.verified_at = datetime.now(timezone.utc)
        existing.account_details = json.dumps(account_meta)
    else:
        conn = PlatformConnection(
            user_id=current_user.id,
            platform=clean_platform,
            credentials_encrypted=json.dumps(connect_req.credentials),
            is_active=True,
            verified_at=datetime.now(timezone.utc),
            account_details=json.dumps(account_meta)
        )
        db.add(conn)

    db.commit()
    return PlatformStatusResponse(
        platform=clean_platform,
        is_connected=True,
        is_active=True,
        account_details=account_meta,
        verified_at=datetime.now(timezone.utc),
        official_api_info=PLATFORM_INFO[clean_platform]
    )


@router.delete("/{platform}/disconnect", status_code=status.HTTP_204_NO_CONTENT)
def disconnect_platform(
    platform: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Disconnect platform integration and wipe stored credentials."""
    clean_platform = platform.lower().strip()
    conn = db.query(PlatformConnection).filter(
        PlatformConnection.user_id == current_user.id,
        PlatformConnection.platform == clean_platform
    ).first()
    if conn:
        db.delete(conn)
        db.commit()
    return None


@router.post("/{platform}/test")
def test_platform_connection(
    platform: str,
    recipient: str,
    message: str = "Hello from WishSync! Official messaging integration test.",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send a real test message to verify the live integration."""
    clean_platform = platform.lower().strip()
    conn = db.query(PlatformConnection).filter(
        PlatformConnection.user_id == current_user.id,
        PlatformConnection.platform == clean_platform
    ).first()

    credentials = {}
    if conn and conn.credentials_encrypted:
        try:
            credentials = json.loads(conn.credentials_encrypted)
        except Exception:
            pass

    adapter = MessagingFactory.get_adapter(clean_platform)
    result = adapter.send_message(recipient=recipient, message=message, credentials=credentials)
    return result.to_dict()

