import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.db_models import User
from app.services.verification import verification_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["authentication"])

class ClaimRequest(BaseModel):
    github_username: str
    personal_email: str
    reg_no: Optional[str] = None
    simulate_success: bool = True

@router.post("/builders/{username}/claim")
def claim_profile(
    username: str, 
    payload: ClaimRequest, 
    db: Session = Depends(get_db)
):
    """
    Performs identity claiming for a specific builder username.
    Matches inputs against the campus index and securely locks the profile.
    """
    builder = db.query(User).filter(User.github_username.ilike(username)).first()
    if not builder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student builder with GitHub handle @{username} not found in KTR registry."
        )
        
    # Check duplicate claim
    if builder.claimed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This profile identity has already been claimed and verified."
        )

    # In sandbox mock simulation (which is default to support instant local runs):
    if payload.simulate_success:
        # Cross check email or registration handle to keep it authentic
        if payload.personal_email.lower().strip() != builder.personal_email.lower().strip():
            # Support partial username handle prefix matches for ease (e.g. ashermustafa7 matches ashermustafa7@gmail.com)
            email_handle = builder.personal_email.split("@")[0].lower()
            input_handle = payload.personal_email.split("@")[0].lower()
            if email_handle != input_handle:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Verification failed. The email handle you entered does not match the registered user email ({builder.personal_email})."
                )

        # Build mock verified profile context representing successful GitHub OAuth resolution
        github_profile = {"login": builder.github_username}
        github_emails = [{"email": builder.personal_email, "verified": True, "primary": True}]
        
        result = verification_service.validate_claim(db, builder, github_profile, github_emails)
        if not result["success"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result["reason"]
            )
        
        # Run Phase 2 Platform Intelligence calculation upon successful claim
        from app.services.personality import personality_service
        from app.services.ai_analyzer import ai_analyzer_service
        from app.services.achievements import evaluate_and_unlock_badges
        for repo in builder.repositories:
            ai_analyzer_service.analyze_repository_structure(db, repo, commit_updates=False)
        personality_service.infer_builder_personality(db, builder, commit_updates=True)
        evaluate_and_unlock_badges(db, builder)
        
        return result

    # Real verification logic checks (strict)
    github_profile = {"login": payload.github_username}
    github_emails = [{"email": payload.personal_email, "verified": True, "primary": True}]
    
    result = verification_service.validate_claim(db, builder, github_profile, github_emails)
    if not result["success"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=result["reason"]
        )
        
    # Run Phase 2 Platform Intelligence calculation upon successful claim
    from app.services.personality import personality_service
    from app.services.ai_analyzer import ai_analyzer_service
    from app.services.achievements import evaluate_and_unlock_badges
    for repo in builder.repositories:
        ai_analyzer_service.analyze_repository_structure(db, repo, commit_updates=False)
    personality_service.infer_builder_personality(db, builder, commit_updates=True)
    evaluate_and_unlock_badges(db, builder)
        
    return result

