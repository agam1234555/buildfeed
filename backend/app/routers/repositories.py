from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from app.core.database import get_db
from app.models.db_models import Repository
from app.schemas.pydantic import RepositoryResponse

router = APIRouter(prefix="/repositories", tags=["Repositories"])

@router.get("/trending", response_model=List[RepositoryResponse])
def get_trending_repositories(
    language: Optional[str] = Query(None, description="Filter by language (e.g. Python, TypeScript)"),
    search: Optional[str] = Query(None, description="Search by repository name"),
    sort_by: str = Query("stars", description="Sort by: stars, forks, active (pushed_at)"),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db)
):
    query = db.query(Repository)

    # 1. Filter by language in languages JSON
    if language:
        # SQLite compatibility: we check if the language exists in JSON text or keys
        lang_filter = f"%\"{language}\"%"
        query = query.filter(func.lower(Repository.languages).like(lang_filter.lower()))

    # 2. Search filter
    if search:
        search_filter = f"%{search.lower()}%"
        query = query.filter(func.lower(Repository.name).like(search_filter))

    # 3. Sort
    if sort_by == "forks":
        query = query.order_by(Repository.forks.desc())
    elif sort_by == "active":
        query = query.order_by(Repository.pushed_at.desc())
    else:
        # default stars
        query = query.order_by(Repository.stars.desc())

    repositories = query.limit(limit).all()
    return repositories
