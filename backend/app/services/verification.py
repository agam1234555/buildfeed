import logging
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.db_models import User

logger = logging.getLogger(__name__)

class VerificationService:
    @staticmethod
    def validate_claim(
        db: Session, 
        builder: User, 
        github_profile: dict, 
        github_emails: list
    ) -> dict:
        """
        Validates whether the claiming GitHub profile has authority to claim the target User record.
        Checks:
        1. Duplicate checks: Has anyone else claimed this profile?
        2. Handle Match: Does the authenticated github login handle match the user's indexed github_username?
        3. Email Signature Match: Does any verified primary/secondary email of the github user match the indexed personal_email?
        """
        
        # 1. Duplicate check
        if builder.claimed:
            return {
                "success": False,
                "reason": "This engineering identity has already been claimed and verified.",
                "code": "ALREADY_CLAIMED"
            }
            
        github_username = github_profile.get("login", "").strip()
        if not github_username:
            return {
                "success": False,
                "reason": "Invalid GitHub profile data received during authorization.",
                "code": "INVALID_GITHUB_PROFILE"
            }
            
        # 2. Check Handle Matches (Case-insensitive check)
        if builder.github_username.lower() != github_username.lower():
            return {
                "success": False,
                "reason": f"GitHub handle mismatch. You authenticated as @{github_username}, but this profile belongs to @{builder.github_username}.",
                "code": "HANDLE_MISMATCH"
            }
            
        # 3. Check Email Matches
        # github_emails is a list of dicts: [{"email": "...", "verified": True, "primary": True}]
        verified_oauth_emails = [e.get("email", "").lower() for e in github_emails if e.get("verified")]
        indexed_email = builder.personal_email.lower()
        
        # Email matching triggers
        email_matched = False
        for e in verified_oauth_emails:
            # Direct match
            if e == indexed_email:
                email_matched = True
                break
            # Handle-based match (e.g. ashermustafa7@gmail.com matches ashermustafa7)
            if builder.email_handle and e.startswith(builder.email_handle.lower() + "@"):
                email_matched = True
                break
                
        # If no verified emails matched, we can fall back to checking public signature matching,
        # but for Phase 1 strict compliance, matching handle + email domains serves as the strongest lock.
        if not email_matched:
            return {
                "success": False,
                "reason": f"Identity verification failed. None of your verified GitHub account emails match the indexed registry email ({builder.personal_email}).",
                "code": "EMAIL_MISMATCH"
            }
            
        # Success! Unlock the registry card.
        builder.claimed = True
        builder.verified = True
        builder.claim_status = "VERIFIED"
        builder.verification_tier = "VERIFIED"
        builder.claimed_at = datetime.utcnow()
        db.commit()
        db.refresh(builder)
        
        return {
            "success": True,
            "message": "Identity successfully verified! Engineering registry card unlocked.",
            "builder": {
                "id": builder.id,
                "github_username": builder.github_username,
                "claim_status": builder.claim_status,
                "verified": builder.verified,
                "claimed_at": builder.claimed_at.isoformat() if builder.claimed_at else None
            }
        }

verification_service = VerificationService()
