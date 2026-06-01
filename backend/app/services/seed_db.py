import os
import csv
import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.models.db_models import User, Repository, Skill, UserSkill, Activity, BuilderScore
from app.services.personality import personality_service
from app.services.ai_analyzer import ai_analyzer_service
from app.services.achievements import pre_seed_badges, evaluate_and_unlock_badges


CSV_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))),
    "SRM_V4_GitHub_Output.csv"
)

SKILLS_SEED = [
    {"name": "Python", "category": "backend"},
    {"name": "TypeScript", "category": "frontend"},
    {"name": "JavaScript", "category": "frontend"},
    {"name": "React", "category": "frontend"},
    {"name": "Node.js", "category": "backend"},
    {"name": "Go", "category": "backend"},
    {"name": "Rust", "category": "systems"},
    {"name": "C++", "category": "systems"},
    {"name": "Java", "category": "backend"},
    {"name": "Swift", "category": "mobile"},
    {"name": "FastAPI", "category": "backend"},
    {"name": "Docker", "category": "devops"},
    {"name": "PyTorch", "category": "ml"},
    {"name": "TensorFlow", "category": "ml"},
    {"name": "SQL", "category": "database"},
]

REPO_TEMPLATES = [
    {"name": "portfolio-website", "desc": "My personal developer portfolio website designed with React, TailwindCSS, and Framer Motion.", "lang": {"TypeScript": 85, "CSS": 10, "HTML": 5}},
    {"name": "dsa-arena", "desc": "Solutions for standard LeetCode, Codeforces, and data structures & algorithms problem challenges in C++.", "lang": {"C++": 100}},
    {"name": "builder-feed-api", "desc": "A high-performance asynchronous REST API built using FastAPI, SQLAlchemy, and Neon Postgres.", "lang": {"Python": 95, "Docker": 5}},
    {"name": "neural-style-transfer", "desc": "Fast PyTorch implementation of style transfer using deep convolutional networks.", "lang": {"Python": 100}},
    {"name": "distributed-task-runner", "desc": "A minimal distributed task queue implementation in Go utilizing Redis for pub/sub.", "lang": {"Go": 98, "Shell": 2}},
    {"name": "e-commerce-microservices", "desc": "Scaleable microservices setup using Spring Boot, Spring Cloud, Kafka, and Postgres.", "lang": {"Java": 92, "Docker": 8}},
    {"name": "ios-habit-tracker", "desc": "A beautiful iOS utility application built entirely using SwiftUI and Combine framework.", "lang": {"Swift": 100}},
    {"name": "chrome-extension-adblock", "desc": "Ultralight extension to block tracking scripts using declarativeNetRequest API.", "lang": {"JavaScript": 100}},
]

CLASSIFICATIONS = [
    "AI Engineer",
    "Fullstack Developer",
    "Competitive Programmer",
    "App Developer",
    "DevOps Engineer",
    "Research Engineer"
]

COLLAB_STATUSES = [
    "Open to Hackathons",
    "Looking for Teammates",
    "Open to Open Source",
    "Not Looking"
]

def get_semantic_rank(xp: int) -> str:
    if xp <= 300:
        return "Explorer"
    elif xp <= 700:
        return "Builder"
    elif xp <= 1200:
        return "Engineer"
    elif xp <= 2000:
        return "Architect"
    elif xp <= 4000:
        return "Systems Elite"
    else:
        return "Ecosystem Titan"

def seed():
    print("[Seed] Initializing database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db: Session = SessionLocal()
    try:
        # 1. Seed Skills
        skill_instances = {}
        for s in SKILLS_SEED:
            skill = Skill(name=s["name"], category=s["category"])
            db.add(skill)
            skill_instances[s["name"].lower()] = skill
        db.commit()
        print(f"[Seed] Seeded {len(SKILLS_SEED)} programming skills.")

        # Seed Badges
        pre_seed_badges(db)


        # 2. Parse CSV
        if not os.path.exists(CSV_PATH):
            print(f"[Seed] Error: SRM_V4_GitHub_Output.csv not found at {CSV_PATH}")
            return

        print(f"[Seed] Reading dataset from {CSV_PATH}...")
        users_count = 0
        skipped_count = 0

        with open(CSV_PATH, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            rows = list(reader)

        for row in rows:
            tier = row.get("tier", "SKIP")
            if tier not in ("HIGH", "REVIEW"):
                skipped_count += 1
                continue

            username = row.get("github_username", "").strip()
            if not username:
                continue

            # V3 Determinations
            bio_text = (row.get("github_bio") or "").lower()
            
            # Classification logic
            builder_class = "Fullstack Developer"
            if any(w in bio_text for w in ["ml", "ai", "pytorch", "deep learning", "neural", "vision", "nlp", "model"]):
                builder_class = "AI Engineer"
            elif any(w in bio_text for w in ["dsa", "competitive", "leetcode", "codeforces", "codechef", "c++", "algorithm"]):
                builder_class = "Competitive Programmer"
            elif any(w in bio_text for w in ["ios", "android", "app", "mobile", "swift", "flutter"]):
                builder_class = "App Developer"
            elif any(w in bio_text for w in ["devops", "docker", "cloud", "aws", "kubernetes", "go", "infra"]):
                builder_class = "DevOps Engineer"
            elif "research" in bio_text or "paper" in bio_text:
                builder_class = "Research Engineer"
            else:
                builder_class = random.choice(["Fullstack Developer", "Competitive Programmer"])

            followers = int(row.get("github_followers", 0) or 0)
            public_repos = int(row.get("github_public_repos", 0) or 0)
            gh_score = float(row.get("github_score", 0.0) or 0.0)

            # V3 Stats
            commits = random.randint(140, 780)
            active_days = random.randint(22, 85)
            streak = random.randint(3, 24)
            collab = random.choice(COLLAB_STATUSES)
            weekly_mom = random.randint(6, 28)

            # Phase 1 Claiming Mock Seeding
            is_claimed = random.random() > 0.75
            status = "VERIFIED" if is_claimed else "UNCLAIMED"
            tier_val = "VERIFIED" if is_claimed else "UNCLAIMED"
            claimed_date = datetime.utcnow() - timedelta(days=random.randint(1, 10)) if is_claimed else None

            # Create User V3
            user = User(
                reg_no=row.get("reg_no", ""),
                name=row.get("name", ""),
                personal_email=row.get("personal_email", ""),
                email_handle=row.get("email_handle", ""),
                github_username=username,
                github_display_name=row.get("github_display_name", ""),
                github_bio=row.get("github_bio", ""),
                github_url=row.get("github_url", ""),
                github_followers=followers,
                github_public_repos=public_repos,
                github_score=gh_score,
                tier=tier,
                resolve_reason=row.get("resolve_reason", ""),
                
                # V2 & V3 Additions
                build_streak=streak,
                classification=builder_class,
                collab_status=collab,
                total_commits=commits,
                active_days=active_days,
                weekly_momentum=weekly_mom,

                # Phase 1 Additions
                claimed=is_claimed,
                verified=is_claimed,
                claim_status=status,
                verification_tier=tier_val,
                claimed_at=claimed_date
            )
            db.add(user)
            db.flush() # get user.id

            # Parse bio for skills
            matched_skills = []
            for skill_name, skill_obj in skill_instances.items():
                if skill_name in bio_text:
                    user_skill = UserSkill(
                        user_id=user.id,
                        skill_id=skill_obj.id,
                        level=random.choice(["intermediate", "expert"])
                    )
                    db.add(user_skill)
                    matched_skills.append(skill_obj.name)

            # Fallback random skills if none matched
            if not matched_skills:
                random_skills = random.sample(list(skill_instances.values()), k=random.randint(1, 3))
                for s_obj in random_skills:
                    user_skill = UserSkill(
                        user_id=user.id,
                        skill_id=s_obj.id,
                        level=random.choice(["beginner", "intermediate", "expert"])
                    )
                    db.add(user_skill)
                    matched_skills.append(s_obj.name)

            # Set user strongest language based on classification/skills
            if matched_skills:
                user.strongest_language = matched_skills[0]
            else:
                user.strongest_language = "Python"

            # Generate Mock Repositories
            num_repos = min(random.randint(3, 5), public_repos or 3)
            user_repos = []
            
            # Select templates matching matched skills
            templates_to_use = []
            for t in REPO_TEMPLATES:
                for k in t["lang"]:
                    if k in matched_skills:
                        templates_to_use.append(t)
                        break
            if not templates_to_use:
                templates_to_use = REPO_TEMPLATES
                
            selected_templates = random.sample(templates_to_use, k=min(num_repos, len(templates_to_use)))

            total_stars_earned = 0
            for i, template in enumerate(selected_templates):
                repo_stars = random.randint(0, 48)
                total_stars_earned += repo_stars
                
                # compute repo quality score dynamically
                quality = round(random.uniform(62.0, 96.0) + (1.2 if len(template["desc"]) > 30 else 0), 2)
                
                repo = Repository(
                    user_id=user.id,
                    name=template["name"],
                    full_name=f"{user.github_username}/{template['name']}",
                    description=template["desc"],
                    url=f"https://github.com/{user.github_username}/{template['name']}",
                    homepage=f"https://{user.github_username}.github.io/{template['name']}" if random.random() > 0.6 else None,
                    stars=repo_stars,
                    forks=random.randint(0, 12),
                    languages=template["lang"],
                    pushed_at=datetime.utcnow() - timedelta(days=random.randint(0, 45)),
                    
                    # V2 & V3
                    quality_score=quality,
                    is_top_project=False,
                    is_pinned=False,
                )
                db.add(repo)
                # Analyze repository structures (Phase 2 additions)
                ai_analyzer_service.analyze_repository_structure(db, repo, commit_updates=False)
                user_repos.append(repo)
            
            db.flush()

            # Set Top Project (highest stars) and Pinned Repositories (up to 3 pinned)
            if user_repos:
                user_repos.sort(key=lambda r: r.stars, reverse=True)
                # Highest star repo is the top project
                user_repos[0].is_top_project = True
                
                # Mark up to 3 repos as pinned
                for r in user_repos[:3]:
                    r.is_pinned = True

            user.total_stars_earned = total_stars_earned

            # Generate Mock Activities FIRST, so we can calculate total_commits and active_days accurately
            active_days_count = random.randint(25, 75)
            # Sample unique days in the last 90 days for contributions
            active_days_list = random.sample(range(0, 90), active_days_count)
            total_commits_sum = 0
            
            for day_ago in active_days_list:
                # Generate 1 to 3 active events per active day
                num_events = random.randint(1, 3)
                for _ in range(num_events):
                    act_repo = random.choice(user_repos) if user_repos else None
                    act_type = random.choice(["push", "pull_request", "issue", "commit"])
                    
                    # Generate realistic hours and minutes on that day
                    hours_ago = random.randint(0, 23)
                    mins_ago = random.randint(0, 59)
                    timestamp = datetime.utcnow() - timedelta(days=day_ago, hours=hours_ago, minutes=mins_ago)
                    
                    commit_count = 0
                    if act_type in ("commit", "push"):
                        commit_count = random.randint(2, 7)
                        total_commits_sum += commit_count
                        msg = f"Pushed {commit_count} commits to {act_repo.name if act_repo else 'main'}"
                    elif act_type == "pull_request":
                        msg = f"Opened pull request #12 in {act_repo.name if act_repo else 'main'}"
                    elif act_type == "issue":
                        msg = f"Reported issue #54 in {act_repo.name if act_repo else 'main'}"
                    else:
                        msg = f"Updated codebase in {act_repo.name if act_repo else 'main'}"

                    activity = Activity(
                        user_id=user.id,
                        repo_id=act_repo.id if act_repo else None,
                        type=act_type,
                        velocity_weight=1.0 if act_type == "commit" else (1.5 if act_type == "pull_request" else 0.5),
                        timestamp=timestamp,
                        details={
                            "message": msg,
                            "branch": "main",
                            "commit_count": commit_count
                        }
                    )
                    db.add(activity)

            # Update User metrics with ACTUAL derived values from its contribution activities
            user.total_commits = total_commits_sum
            user.active_days = active_days_count

            # Compute V2/V3 gamified XP & Levels & Semantic Rank using ACTUAL total_commits_sum
            xp = (public_repos * 15) + (followers * 5) + (total_stars_earned * 10) + (total_commits_sum * 2)
            xp = min(xp, 4800) # cap XP
            user.builder_xp = xp
            level = max(1, min(12, 1 + (xp // 100)))
            user.builder_level = level
            user.semantic_rank = get_semantic_rank(xp)

            # Infer developer personality (Phase 2 additions)
            personality_service.infer_builder_personality(db, user, commit_updates=False)

            # Create Builder Scores with velocity aligned to actual commit volume
            gh_score_scaled = user.github_score * 100.0 if user.github_score <= 1.0 else user.github_score
            b_score = BuilderScore(
                user_id=user.id,
                github_score=round(gh_score_scaled, 2),
                srm_score=round(random.uniform(75.0, 96.0), 2),
                repository_quality_score=round(random.uniform(60.0, 94.0), 2),
                velocity_score=round(min(100.0, max(40.0, (total_commits_sum / 5.0) + random.uniform(10.0, 30.0))), 2)
            )
            db.add(b_score)

            # Evaluate and unlock achievements/badges dynamically
            evaluate_and_unlock_badges(db, user)

            users_count += 1


        # Calculate Rankings
        db.commit()
        
        # Rank users based on average metrics
        all_scores = db.query(BuilderScore).all()
        all_scores.sort(key=lambda s: (s.github_score + s.srm_score + s.repository_quality_score + s.velocity_score), reverse=True)
        for rank, score in enumerate(all_scores, 1):
            score.ranking = rank
        
        db.commit()
        
        # Pre-seed Phase 4 Teams, Memberships, and AI Peer critiques
        pre_seed_teams_and_reviews(db)
        
        print(f"[Seed] Successfully loaded {users_count} verified student builders (skipped {skipped_count} skipped/unverified records).")

    except Exception as e:
        db.rollback()
        print(f"[Seed] Error during database seeding: {e}")
        raise e
    finally:
        db.close()


def pre_seed_teams_and_reviews(db: Session):
    """Pre-seeds organizations/teams and generates collaborative edges and AI reviews."""
    print("[Seed] Pre-seeding Faction Teams and AI critiques...")
    from app.models.db_models import Team, UserTeam, Repository
    from app.services.ai_reviewer import generate_structural_peer_review
    import random
    
    # 1. Create Teams aligned with Factions
    teams_data = [
        {"name": "Sigma Concurrency Squad", "desc": "Low-level concurrency systems, runtime profiling, and algorithmic efficiency.", "faction": "Systems", "class_filters": ["Competitive Programmer", "DevOps Engineer"]},
        {"name": "Aerospatial DeepNet Lab", "desc": "Classroom research cohort training convolutional pipelines and multi-layer neural networks.", "faction": "AI", "class_filters": ["AI Engineer", "Research Engineer"]},
        {"name": "Vapor Web Alliance", "desc": "Asynchronous microservices orchestration, caching pools, and web framework engineers.", "faction": "Web", "class_filters": ["Fullstack Developer"]},
        {"name": "Swift Native Core", "desc": "High-fidelity native architectures, local data caching, and user interface systems.", "faction": "Mobile", "class_filters": ["App Developer"]}
    ]
    
    seeded_teams = []
    for t_info in teams_data:
        existing = db.query(Team).filter(Team.name == t_info["name"]).first()
        if not existing:
            team = Team(
                name=t_info["name"],
                description=t_info["desc"],
                faction_alignment=t_info["faction"],
                aggregate_xp=random.randint(12000, 34000)
            )
            db.add(team)
            db.flush()
            seeded_teams.append((team, t_info["class_filters"]))
        else:
            seeded_teams.append((existing, t_info["class_filters"]))
            
    # 2. Add members to Teams based on their classification
    all_users = db.query(User).all()
    for user in all_users:
        # Match with teams
        for team, filters in seeded_teams:
            if user.classification in filters:
                existing_member = db.query(UserTeam).filter(
                    UserTeam.user_id == user.id,
                    UserTeam.team_id == team.id
                ).first()
                if not existing_member:
                    member = UserTeam(user_id=user.id, team_id=team.id)
                    db.add(member)
                    
        # 3. Pre-seed AI Reviews for the user's top/pinned repositories
        for repo in user.repositories[:2]:
            generate_structural_peer_review(db, user, repo)
            
    db.commit()
    print("[Seed] Finished pre-seeding factions, collaborative nodes, and AI structural reviews successfully.")


if __name__ == "__main__":
    seed()

