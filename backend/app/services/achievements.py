from datetime import datetime
from typing import List
from sqlalchemy.orm import Session
from app.models.db_models import Badge, UserBadge, User

DEFAULT_BADGES = [
    {
        "name": "Verified Builder",
        "description": "Successfully claimed and verified their developer profile.",
        "icon_type": "Award",
        "criteria_type": "claimed",
        "criteria_value": 1
    },
    {
        "name": "Open Source Hero",
        "description": "Earned 10 or more GitHub repository stars.",
        "icon_type": "Star",
        "criteria_type": "stars",
        "criteria_value": 10
    },
    {
        "name": "Systems Specialist",
        "description": "Mastered low-level systems, CP, or DevOps pipelines.",
        "icon_type": "Cpu",
        "criteria_type": "classification",
        "criteria_value": 1
    },
    {
        "name": "AI Researcher",
        "description": "Built state-of-the-art ML models or published papers.",
        "icon_type": "Sparkles",
        "criteria_type": "classification",
        "criteria_value": 2
    },
    {
        "name": "Streak Master",
        "description": "Maintained a continuous build streak of 10+ days.",
        "icon_type": "Flame",
        "criteria_type": "streak",
        "criteria_value": 10
    },
    {
        "name": "Code Shipment Titan",
        "description": "Shipped over 300+ career commits to repository branches.",
        "icon_type": "Award",
        "criteria_type": "commits",
        "criteria_value": 300
    }
]

def pre_seed_badges(db: Session):
    """Seed the 6 default badges into the database if they don't already exist."""
    print("[Achievements] Pre-seeding default badges...")
    seeded_count = 0
    for badge_data in DEFAULT_BADGES:
        existing = db.query(Badge).filter(Badge.name == badge_data["name"]).first()
        if not existing:
            badge = Badge(
                name=badge_data["name"],
                description=badge_data["description"],
                icon_type=badge_data["icon_type"],
                criteria_type=badge_data["criteria_type"],
                criteria_value=badge_data["criteria_value"]
            )
            db.add(badge)
            seeded_count += 1
    db.commit()
    print(f"[Achievements] Pre-seeded {seeded_count} new default badges.")

def evaluate_and_unlock_badges(db: Session, user: User) -> List[UserBadge]:
    """
    Evaluate user stats and unlock achievements if the user matches criteria.
    Returns a list of newly unlocked UserBadge records.
    """
    # 1. Fetch all badges
    all_badges = db.query(Badge).all()
    if not all_badges:
        # Fallback in case seeding was missed
        pre_seed_badges(db)
        all_badges = db.query(Badge).all()

    # 2. Get currently unlocked badge IDs for this user
    unlocked_badge_ids = {ub.badge_id for ub in user.badges}

    new_unlocks = []
    for badge in all_badges:
        if badge.id in unlocked_badge_ids:
            continue

        should_unlock = False

        if badge.criteria_type == "claimed":
            if user.claimed:
                should_unlock = True

        elif badge.criteria_type == "stars":
            if user.total_stars_earned >= badge.criteria_value:
                should_unlock = True

        elif badge.criteria_type == "streak":
            if user.build_streak >= badge.criteria_value:
                should_unlock = True

        elif badge.criteria_type == "commits":
            if user.total_commits >= badge.criteria_value:
                should_unlock = True

        elif badge.criteria_type == "classification":
            if badge.name == "Systems Specialist":
                if user.classification in ("Competitive Programmer", "DevOps Engineer"):
                    should_unlock = True
            elif badge.name == "AI Researcher":
                if user.classification in ("AI Engineer", "Research Engineer"):
                    should_unlock = True

        if should_unlock:
            ub = UserBadge(
                user_id=user.id,
                badge_id=badge.id,
                unlocked_at=datetime.utcnow()
            )
            db.add(ub)
            new_unlocks.append(ub)

    if new_unlocks:
        db.commit()
        # Refresh relation
        for ub in new_unlocks:
            db.refresh(ub)
            
    return new_unlocks
