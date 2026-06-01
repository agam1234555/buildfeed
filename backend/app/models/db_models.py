import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, JSON, Table, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    reg_no = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    personal_email = Column(String(100), unique=True, nullable=False, index=True)
    email_handle = Column(String(50), nullable=True)
    
    # GitHub features
    github_username = Column(String(100), unique=True, nullable=True, index=True)
    github_display_name = Column(String(100), nullable=True)
    github_bio = Column(String(500), nullable=True)
    github_url = Column(String(200), nullable=True)
    github_followers = Column(Integer, default=0)
    github_public_repos = Column(Integer, default=0)
    
    # Gamification & Portfolio V2 additions
    builder_xp = Column(Integer, default=0)
    builder_level = Column(Integer, default=1)
    build_streak = Column(Integer, default=0)
    classification = Column(String(50), nullable=True) # AI Engineer, Fullstack, CP, App Dev, DevOps, Research
    collab_status = Column(String(50), default="Open to Hackathons")
    total_commits = Column(Integer, default=0)
    active_days = Column(Integer, default=0)
    total_stars_earned = Column(Integer, default=0)
    strongest_language = Column(String(50), nullable=True)
    
    # Portfolio V3 additions
    weekly_momentum = Column(Integer, default=0)
    semantic_rank = Column(String(50), default="Novice Engineer")

    # Cognitive capability radar scores (Phase 2)
    cognitive_design = Column(Integer, default=50)
    cognitive_execution = Column(Integer, default=50)
    cognitive_research = Column(Integer, default=50)
    cognitive_aesthetics = Column(Integer, default=50)
    cognitive_rigor = Column(Integer, default=50)
    archetype_summary = Column(String(500), nullable=True)

    # Phase 1 Claiming additions
    claimed = Column(Boolean, default=False, nullable=False)
    verified = Column(Boolean, default=False, nullable=False)
    verification_tier = Column(String(50), default="UNCLAIMED", nullable=False)
    claim_status = Column(String(50), default="UNCLAIMED", nullable=False)
    claimed_at = Column(DateTime, nullable=True)

    # Verification details
    github_score = Column(Float, default=0.0)
    tier = Column(String(20), default="SKIP", index=True) # HIGH, REVIEW, SKIP
    resolve_reason = Column(String(200), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    repositories = relationship("Repository", back_populates="owner", cascade="all, delete-orphan")
    activities = relationship("Activity", back_populates="user", cascade="all, delete-orphan")
    score_profile = relationship("BuilderScore", back_populates="user", uselist=False, cascade="all, delete-orphan")
    skills = relationship("UserSkill", back_populates="user", cascade="all, delete-orphan")
    badges = relationship("UserBadge", back_populates="user", cascade="all, delete-orphan")
    teams = relationship("UserTeam", back_populates="user", cascade="all, delete-orphan")
    ai_reviews = relationship("AIReview", back_populates="user", cascade="all, delete-orphan")



class Repository(Base):
    __tablename__ = "repositories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    full_name = Column(String(200), unique=True, nullable=False)
    description = Column(String(500), nullable=True)
    url = Column(String(200), nullable=False)
    homepage = Column(String(200), nullable=True)
    stars = Column(Integer, default=0)
    forks = Column(Integer, default=0)
    languages = Column(JSON, nullable=True) # Dictionary of language: size/percentage
    pushed_at = Column(DateTime, nullable=True)
    
    # Portfolio V2 & V3 additions
    quality_score = Column(Float, default=0.0)
    is_top_project = Column(Boolean, default=False)
    is_pinned = Column(Boolean, default=False)
    
    # Phase 2 Platform Intelligence additions
    architecture_pattern = Column(String(100), default="Client-Server Monolith")
    compliance_score = Column(Float, default=100.0)
    compliance_details = Column(JSON, nullable=True) # e.g. {"Type Safety": "PASS", "Secret Leaks": "ZERO LEAKS", "Concurrence Safety": "DETECTED"}
    subsystem_complexity = Column(String(50), default="Standard") # High, Moderate, Standard
    file_layout_summary = Column(JSON, nullable=True) # Directory tree maps
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    owner = relationship("User", back_populates="repositories")
    activities = relationship("Activity", back_populates="repository")


class Skill(Base):
    __tablename__ = "skills"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, nullable=False, index=True)
    category = Column(String(50), nullable=True) # e.g. frontend, backend, ml, devops, database
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    users = relationship("UserSkill", back_populates="skill")


class UserSkill(Base):
    __tablename__ = "user_skills"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    level = Column(String(30), default="intermediate") # beginner, intermediate, expert
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="skills")
    skill = relationship("Skill", back_populates="users")


class Activity(Base):
    __tablename__ = "activities"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    repo_id = Column(String(36), ForeignKey("repositories.id", ondelete="SET NULL"), nullable=True)
    type = Column(String(50), nullable=False) # push, commit, pull_request, issue, release
    velocity_weight = Column(Float, default=1.0)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)
    details = Column(JSON, nullable=True) # JSON payload with commit message, branch, etc.
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="activities")
    repository = relationship("Repository", back_populates="activities")


class BuilderScore(Base):
    __tablename__ = "builder_scores"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    srm_score = Column(Float, default=0.0)
    github_score = Column(Float, default=0.0)
    repository_quality_score = Column(Float, default=0.0)
    velocity_score = Column(Float, default=0.0)
    ranking = Column(Integer, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="score_profile")


class Shortlist(Base):
    __tablename__ = "recruiter_shortlists"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    notes = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User")


class Badge(Base):
    __tablename__ = "badges"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(String(200), nullable=False)
    icon_type = Column(String(30), default="Award") # Award, Flame, Cpu, Star, Sparkles
    criteria_type = Column(String(50), nullable=False) # stars, commits, streak, claimed, classification
    criteria_value = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    users = relationship("UserBadge", back_populates="badge", cascade="all, delete-orphan")


class UserBadge(Base):
    __tablename__ = "user_badges"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    badge_id = Column(String(36), ForeignKey("badges.id", ondelete="CASCADE"), nullable=False)
    unlocked_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="badges")
    badge = relationship("Badge", back_populates="users")


class Team(Base):
    __tablename__ = "teams"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(500), nullable=True)
    avatar_url = Column(String(200), nullable=True)
    faction_alignment = Column(String(50), nullable=True) # Systems, AI, Web, etc.
    aggregate_xp = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    members = relationship("UserTeam", back_populates="team", cascade="all, delete-orphan")


class UserTeam(Base):
    __tablename__ = "user_teams"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    team_id = Column(String(36), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="teams")
    team = relationship("Team", back_populates="members")


class AIReview(Base):
    __tablename__ = "ai_reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    repository_id = Column(String(36), ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False)
    code_grade = Column(String(10), default="A")
    structural_critique = Column(JSON, nullable=True) # dict with code quality tips
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="ai_reviews")
    repository = relationship("Repository")

