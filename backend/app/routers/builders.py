from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from app.core.database import get_db
from app.models.db_models import User, Repository, Skill, UserSkill, Activity, BuilderScore
from app.schemas.pydantic import UserResponse, BuildersListResponse, DetailedBuilderProfile, LiveActivityFeedResponse, AIReviewResponse

import random

router = APIRouter(prefix="/builders", tags=["Builders"])

@router.get("", response_model=BuildersListResponse)
def get_builders(
    tier: Optional[str] = Query(None, description="Filter by tier: HIGH or REVIEW"),
    skill: Optional[str] = Query(None, description="Filter by programming skill name (e.g. Python)"),
    search: Optional[str] = Query(None, description="Case-insensitive search on name or github_username"),
    sort_by: str = Query("score", description="Sort fields: score, followers, repos, name"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(User)

    # 1. Tier filtering
    if tier:
        query = query.filter(User.tier == tier.upper())
    else:
        # Default: only return HIGH or REVIEW (exclude SKIP)
        query = query.filter(User.tier.in_(["HIGH", "REVIEW"]))

    # 2. Skill filtering
    if skill:
        query = query.join(UserSkill).join(Skill).filter(func.lower(Skill.name) == skill.lower())

    # 3. Search filtering
    if search:
        search_filter = f"%{search.lower()}%"
        query = query.filter(
            (func.lower(User.name).like(search_filter)) | 
            (func.lower(User.github_username).like(search_filter))
        )

    # 4. Sorting
    if sort_by == "followers":
        query = query.order_by(User.github_followers.desc())
    elif sort_by == "repos":
        query = query.order_by(User.github_public_repos.desc())
    elif sort_by == "name":
        query = query.order_by(User.name.asc())
    elif sort_by == "trending":
        query = query.order_by(User.weekly_momentum.desc())
    else:
        # Default: sort by github_score
        query = query.order_by(User.github_score.desc())

    # Count total
    total = query.count()

    # Pagination offset
    offset = (page - 1) * limit
    builders = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "builders": builders
    }


@router.get("/activity", response_model=List[LiveActivityFeedResponse])
def get_recent_activities(limit: int = Query(20, ge=1, le=50), db: Session = Depends(get_db)):
    # Query database activities joining users and repositories
    activities = db.query(Activity).join(User).order_by(Activity.timestamp.desc()).limit(limit).all()
    
    feed = []
    for act in activities:
        # Determine a dynamic readable description based on activity type
        desc = ""
        user_name = act.user.name
        repo_name = act.repository.name if act.repository else None
        event_type = act.type
        
        # Add a few fun streak milestone events randomly based on user details
        if random.random() > 0.8:
            desc = f"{user_name} reached a {act.user.build_streak}-day build streak! 🔥"
            event_type = "streak"
        else:
            if event_type == "commit":
                desc = f"{user_name} pushed {random.randint(2, 14)} commits to {repo_name or 'repository'}"
            elif event_type == "pull_request":
                desc = f"{user_name} opened a pull request in {repo_name or 'project'}"
            elif event_type == "issue":
                desc = f"{user_name} reported an issue in {repo_name or 'project'}"
            elif event_type == "push":
                desc = f"{user_name} updated codebase for {repo_name or 'project'}"
            else:
                desc = f"{user_name} triggered build event in {repo_name or 'project'}"
            
        feed.append({
            "id": act.id,
            "builder_name": user_name,
            "github_username": act.user.github_username,
            "repo_name": repo_name,
            "event_type": event_type,
            "description": desc,
            "timestamp": act.timestamp
        })
        
    return feed


@router.get("/{username}", response_model=DetailedBuilderProfile)
def get_builder_profile(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(func.lower(User.github_username) == username.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Builder profile not found")
        
    return user


@router.post("/simulate-activity", response_model=LiveActivityFeedResponse)
async def simulate_builder_activity(db: Session = Depends(get_db)):
    """
    Manually trigger a simulated developer activity event.
    Saves the activity to the database and broadcasts it over WebSocket.
    """
    from datetime import datetime
    import uuid
    from app.core.ws_manager import ws_manager
    
    # Pick a random claimed/verified user (or any user if none are claimed)
    users = db.query(User).filter(User.claimed == True).all()
    if not users:
        users = db.query(User).all()
    
    if not users:
        raise HTTPException(status_code=400, detail="No users found in database to simulate activity for.")
        
    user = random.choice(users)
    repo = random.choice(user.repositories) if user.repositories else None
    
    event_type = random.choice(["commit", "push", "pull_request", "streak"])
    timestamp = datetime.utcnow()
    
    if event_type == "streak":
        user.build_streak += 1
        db.add(user)
        desc = f"{user.name} reached a {user.build_streak}-day build streak! 🔥"
    elif event_type == "commit":
        commits = random.randint(2, 8)
        user.total_commits += commits
        db.add(user)
        desc = f"{user.name} pushed {commits} commits to {repo.name if repo else 'main'}"
    elif event_type == "pull_request":
        desc = f"{user.name} opened a pull request in {repo.name if repo else 'project'}"
    else:
        desc = f"{user.name} updated codebase for {repo.name if repo else 'project'}"
        
    activity_id = str(uuid.uuid4())
    act = Activity(
        id=activity_id,
        user_id=user.id,
        repo_id=repo.id if repo else None,
        type=event_type,
        velocity_weight=1.5 if event_type == "pull_request" else 1.0,
        timestamp=timestamp,
        details={"message": desc, "branch": "main"}
    )
    db.add(act)
    db.commit()
    db.refresh(act)
    
    payload = {
        "id": act.id,
        "builder_name": user.name,
        "github_username": user.github_username,
        "repo_name": repo.name if repo else None,
        "event_type": event_type,
        "description": desc,
        "timestamp": act.timestamp.isoformat()
    }

    
    await ws_manager.broadcast(payload)
    
    return payload


@router.post("/{username}/matchmaker")
def get_builder_matchmaker_squad(username: str, db: Session = Depends(get_db)):
    """
    Triggers dynamic synergy squad matchmaking for a specific student builder.
    """
    user = db.query(User).filter(func.lower(User.github_username) == username.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Builder not found to compute synergy matches.")
        
    from app.services.matchmaker import generate_synergy_squad
    squad_data = generate_synergy_squad(db, user)
    return squad_data


@router.get("/{username}/repositories/{repo_name}/dependency-graph")
def get_repository_dependency_graph(username: str, repo_name: str, db: Session = Depends(get_db)):
    """
    Exposes the node-link package import relationship graph for the repository.
    """
    user = db.query(User).filter(func.lower(User.github_username) == username.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Builder profile not found.")
        
    repo = db.query(Repository).filter(
        Repository.user_id == user.id,
        func.lower(Repository.name) == repo_name.lower()
    ).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found in builder records.")
        
    from app.services.dependency_map import parse_repository_blueprint_nodes
    return parse_repository_blueprint_nodes(repo.name)


@router.post("/{username}/repositories/{repo_name}/trigger-review", response_model=AIReviewResponse)
def trigger_ai_code_review(username: str, repo_name: str, db: Session = Depends(get_db)):
    """
    Allows builders or recruiters to manually compile a structural critique for a repository.
    """
    user = db.query(User).filter(func.lower(User.github_username) == username.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Builder profile not found.")
        
    repo = db.query(Repository).filter(
        Repository.user_id == user.id,
        func.lower(Repository.name) == repo_name.lower()
    ).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")
        
    from app.services.ai_reviewer import generate_structural_peer_review
    review = generate_structural_peer_review(db, user, repo)
    return review




