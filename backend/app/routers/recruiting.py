import logging
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from app.core.database import get_db
from app.models.db_models import User, Shortlist, Skill, UserSkill
from app.schemas.pydantic import UserResponse, BuildersListResponse, ShortlistResponse, ShortlistRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/recruiting", tags=["Recruiting"])

@router.get("/builders", response_model=BuildersListResponse)
def search_builders_for_recruiting(
    search: Optional[str] = Query(None, description="Search by name or github username"),
    skill: Optional[str] = Query(None, description="Filter by programming skill (e.g. Go)"),
    classification: Optional[str] = Query(None, description="Filter by engineering classification/archetype"),
    min_xp: Optional[int] = Query(None, ge=0),
    min_level: Optional[int] = Query(None, ge=1),
    min_design: Optional[int] = Query(None, ge=0, le=100),
    min_execution: Optional[int] = Query(None, ge=0, le=100),
    min_research: Optional[int] = Query(None, ge=0, le=100),
    min_aesthetics: Optional[int] = Query(None, ge=0, le=100),
    min_rigor: Optional[int] = Query(None, ge=0, le=100),
    claimed_only: Optional[bool] = Query(False, description="Filter by claimed identities only"),
    sort_by: str = Query("xp", description="Sort fields: xp, level, stars, commits, design, speed, rigor, research, aesthetics"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Highly advanced candidate search terminal designed for recruiters.
    Supports complex filtering across cognitive capabilities, stack skills, and shipping volume.
    """
    query = db.query(User).filter(User.tier.in_(["HIGH", "REVIEW"]))

    # 1. Search Query (Name/GitHub Username)
    if search:
        search_filter = f"%{search.lower()}%"
        query = query.filter(
            (func.lower(User.name).like(search_filter)) | 
            (func.lower(User.github_username).like(search_filter))
        )

    # 2. Tech Skill filter
    if skill:
        query = query.join(UserSkill).join(Skill).filter(func.lower(Skill.name) == skill.lower())

    # 3. Archetype classification
    if classification:
        query = query.filter(User.classification == classification)

    # 4. Level & XP limits
    if min_xp is not None:
        query = query.filter(User.builder_xp >= min_xp)
    if min_level is not None:
        query = query.filter(User.builder_level >= min_level)

    # 5. Cognitive capability sliders
    if min_design is not None:
        query = query.filter(User.cognitive_design >= min_design)
    if min_execution is not None:
        query = query.filter(User.cognitive_execution >= min_execution)
    if min_research is not None:
        query = query.filter(User.cognitive_research >= min_research)
    if min_aesthetics is not None:
        query = query.filter(User.cognitive_aesthetics >= min_aesthetics)
    if min_rigor is not None:
        query = query.filter(User.cognitive_rigor >= min_rigor)

    # 6. Claimed status
    if claimed_only:
        query = query.filter(User.claimed == True)

    # 7. Sorting
    if sort_by == "level":
        query = query.order_by(User.builder_level.desc())
    elif sort_by == "stars":
        query = query.order_by(User.total_stars_earned.desc())
    elif sort_by == "commits":
        query = query.order_by(User.total_commits.desc())
    elif sort_by == "design":
        query = query.order_by(User.cognitive_design.desc())
    elif sort_by == "speed":
        query = query.order_by(User.cognitive_execution.desc())
    elif sort_by == "research":
        query = query.order_by(User.cognitive_research.desc())
    elif sort_by == "aesthetics":
        query = query.order_by(User.cognitive_aesthetics.desc())
    elif sort_by == "rigor":
        query = query.order_by(User.cognitive_rigor.desc())
    else:
        # Default: sort by XP
        query = query.order_by(User.builder_xp.desc())

    total = query.count()
    offset = (page - 1) * limit
    builders = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "builders": builders
    }

@router.get("/shortlist", response_model=List[ShortlistResponse])
def get_recruiter_shortlist(db: Session = Depends(get_db)):
    """
    Returns all candidates currently saved to the recruiter shortlist.
    """
    shortlist = db.query(Shortlist).order_by(Shortlist.created_at.desc()).all()
    return shortlist

@router.post("/shortlist/{user_id}", response_model=ShortlistResponse)
def add_to_recruiter_shortlist(
    user_id: str,
    payload: ShortlistRequest,
    db: Session = Depends(get_db)
):
    """
    Adds a candidate to the recruiter shortlist, optionally mapping custom recruiter reviews/notes.
    """
    # Verify candidate exists
    builder = db.query(User).filter(User.id == user_id).first()
    if not builder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student builder not found in ecosystem registry."
        )

    # Check already shortlisted
    existing = db.query(Shortlist).filter(Shortlist.user_id == user_id).first()
    if existing:
        # Update existing notes if provided
        if payload.notes is not None:
            existing.notes = payload.notes
            db.commit()
            db.refresh(existing)
        return existing

    # Create new shortlist entry
    item = Shortlist(
        user_id=user_id,
        notes=payload.notes
    )
    db.add(item)
    
    try:
        db.commit()
        db.refresh(item)
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to shortlist builder: {e}"
        )
        
    return item

@router.delete("/shortlist/{user_id}")
def remove_from_recruiter_shortlist(user_id: str, db: Session = Depends(get_db)):
    """
    Removes a student builder from the recruiting shortlist.
    """
    item = db.query(Shortlist).filter(Shortlist.user_id == user_id).first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Candidate is not shortlisted."
        )

    db.delete(item)
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to remove candidate from shortlist: {e}"
        )

    return {"message": "Candidate successfully removed from recruiter shortlist."}
