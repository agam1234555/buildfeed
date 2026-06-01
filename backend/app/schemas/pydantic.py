from pydantic import BaseModel
from typing import List, Dict, Optional, Any
from datetime import datetime

class BuilderScoreBase(BaseModel):
    srm_score: float
    github_score: float
    repository_quality_score: float
    velocity_score: float
    ranking: Optional[int] = None

class BuilderScoreResponse(BuilderScoreBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class RepositoryBase(BaseModel):
    name: str
    full_name: str
    description: Optional[str] = None
    url: str
    homepage: Optional[str] = None
    stars: int
    forks: int
    languages: Optional[Dict[str, Any]] = None
    pushed_at: Optional[datetime] = None
    quality_score: float = 0.0
    is_top_project: bool = False
    is_pinned: bool = False
    
    # Phase 2 additions
    architecture_pattern: str = "Client-Server Monolith"
    compliance_score: float = 100.0
    compliance_details: Optional[Dict[str, Any]] = None
    subsystem_complexity: str = "Standard"
    file_layout_summary: Optional[Dict[str, Any]] = None

class RepositoryResponse(RepositoryBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SkillBase(BaseModel):
    name: str
    category: Optional[str] = None

class SkillResponse(SkillBase):
    id: str

    class Config:
        from_attributes = True


class UserSkillResponse(BaseModel):
    id: str
    level: str
    skill: SkillResponse

    class Config:
        from_attributes = True


class ActivityBase(BaseModel):
    type: str
    velocity_weight: float
    timestamp: datetime
    details: Optional[Dict[str, Any]] = None

class ActivityResponse(ActivityBase):
    id: str
    user_id: str
    repo_id: Optional[str] = None

    class Config:
        from_attributes = True


class UserBase(BaseModel):
    reg_no: str
    name: str
    personal_email: str
    email_handle: Optional[str] = None
    github_username: Optional[str] = None
    github_display_name: Optional[str] = None
    github_bio: Optional[str] = None
    github_url: Optional[str] = None
    github_followers: int = 0
    github_public_repos: int = 0
    github_score: float = 0.0
    tier: str = "SKIP"
    resolve_reason: Optional[str] = None
    
    # V2 additions
    builder_xp: int = 0
    builder_level: int = 1
    build_streak: int = 0
    classification: Optional[str] = None
    collab_status: str = "Open to Hackathons"
    total_commits: int = 0
    active_days: int = 0
    total_stars_earned: int = 0
    strongest_language: Optional[str] = None
    
    # V3 additions
    weekly_momentum: int = 0
    semantic_rank: str = "Novice Engineer"

    # Phase 1 additions
    claimed: bool = False
    verified: bool = False
    verification_tier: str = "UNCLAIMED"
    claim_status: str = "UNCLAIMED"
    claimed_at: Optional[datetime] = None
    
    # Phase 2 additions
    cognitive_design: int = 50
    cognitive_execution: int = 50
    cognitive_research: int = 50
    cognitive_aesthetics: int = 50
    cognitive_rigor: int = 50
    archetype_summary: Optional[str] = None

class UserResponse(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BadgeResponse(BaseModel):
    id: str
    name: str
    description: str
    icon_type: str
    criteria_type: str
    criteria_value: int
    created_at: datetime

    class Config:
        from_attributes = True


class UserBadgeResponse(BaseModel):
    id: str
    unlocked_at: datetime
    badge: BadgeResponse

    class Config:
        from_attributes = True


class TeamResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    avatar_url: Optional[str] = None
    faction_alignment: Optional[str] = None
    aggregate_xp: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class UserTeamResponse(BaseModel):
    id: str
    joined_at: datetime
    team: TeamResponse

    class Config:
        from_attributes = True


class AIReviewResponse(BaseModel):
    id: str
    user_id: str
    repository_id: str
    code_grade: str
    structural_critique: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DetailedBuilderProfile(UserResponse):
    repositories: List[RepositoryResponse] = []
    skills: List[UserSkillResponse] = []
    score_profile: Optional[BuilderScoreBase] = None
    activities: List[ActivityResponse] = []
    badges: List[UserBadgeResponse] = []
    teams: List[UserTeamResponse] = []
    ai_reviews: List[AIReviewResponse] = []

    class Config:
        from_attributes = True




class BuildersListResponse(BaseModel):
    total: int
    page: int
    limit: int
    builders: List[UserResponse]


class LanguageDistribution(BaseModel):
    language: str
    count: int
    percentage: float


class GlobalAnalytics(BaseModel):
    total_builders: int
    total_high_tier: int
    total_review_tier: int
    total_repositories: int
    avg_repos_per_builder: float
    total_stars: int
    top_languages: List[LanguageDistribution]
    tier_distribution: Dict[str, int]


class LiveActivityFeedResponse(BaseModel):
    id: str
    builder_name: str
    github_username: str
    repo_name: Optional[str] = None
    event_type: str # push, commit, pull_request, streak, followers
    description: str
    timestamp: datetime

    class Config:
        from_attributes = True


class ShortlistRequest(BaseModel):
    notes: Optional[str] = None


class ShortlistResponse(BaseModel):
    id: str
    user_id: str
    notes: Optional[str] = None
    created_at: datetime
    user: UserResponse

    class Config:
        from_attributes = True
