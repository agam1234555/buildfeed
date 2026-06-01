from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict
from app.core.database import get_db
from app.models.db_models import User, Repository
from app.schemas.pydantic import GlobalAnalytics, LanguageDistribution

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/dashboard", response_model=GlobalAnalytics)
def get_dashboard_analytics(db: Session = Depends(get_db)):
    # 1. Total builders in verified tiers
    total_builders = db.query(User).filter(User.tier.in_(["HIGH", "REVIEW"])).count()
    total_high_tier = db.query(User).filter(User.tier == "HIGH").count()
    total_review_tier = db.query(User).filter(User.tier == "REVIEW").count()

    # Tier distribution
    tier_distribution = {
        "HIGH": total_high_tier,
        "REVIEW": total_review_tier
    }

    # 2. Repository stats
    total_repositories = db.query(Repository).count()
    avg_repos = (total_repositories / total_builders) if total_builders > 0 else 0.0

    # 3. Total Stars
    total_stars = db.query(func.sum(Repository.stars)).scalar() or 0

    # 4. Languages distribution
    repos = db.query(Repository.languages).all()
    lang_counts = {}
    for r in repos:
        if r.languages and isinstance(r.languages, dict):
            for lang in r.languages.keys():
                lang_counts[lang] = lang_counts.get(lang, 0) + 1

    total_lang_instances = sum(lang_counts.values())
    top_languages = []
    
    # Sort languages
    sorted_langs = sorted(lang_counts.items(), key=lambda item: item[1], reverse=True)
    for lang, count in sorted_langs[:8]: # top 8
        percentage = (count / total_lang_instances * 100.0) if total_lang_instances > 0 else 0.0
        top_languages.append(
            LanguageDistribution(
                language=lang,
                count=count,
                percentage=round(percentage, 2)
            )
        )

    return GlobalAnalytics(
        total_builders=total_builders,
        total_high_tier=total_high_tier,
        total_review_tier=total_review_tier,
        total_repositories=total_repositories,
        avg_repos_per_builder=round(avg_repos, 2),
        total_stars=total_stars,
        top_languages=top_languages,
        tier_distribution=tier_distribution
    )


@router.get("/factions")
def get_factions_analytics(db: Session = Depends(get_db)):
    """
    Returns campus-wide aggregated metrics across developer class factions.
    """
    factions_query = db.query(
        User.classification,
        func.count(User.id).label("builders_count"),
        func.sum(User.builder_xp).label("total_xp"),
        func.avg(User.builder_xp).label("avg_xp"),
        func.sum(User.total_stars_earned).label("total_stars")
    ).filter(User.tier.in_(["HIGH", "REVIEW"])).group_by(User.classification).all()

    factions_data = []
    for row in factions_query:
        if not row.classification:
            continue
        factions_data.append({
            "name": row.classification,
            "builders_count": row.builders_count,
            "total_xp": row.total_xp or 0,
            "avg_xp": round(row.avg_xp or 0.0, 1),
            "total_stars": row.total_stars or 0
        })

    # Sort factions by total XP
    factions_data.sort(key=lambda f: f["total_xp"], reverse=True)
    return factions_data

