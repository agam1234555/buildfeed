from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.db_models import User

def generate_synergy_squad(db: Session, primary_user: User) -> Dict[str, Any]:
    """
    Greedy optimization algorithm to assemble a 3-builder hackathon squad.
    Finds 2 complementary builders that maximize radar trait coverage and tech stack balance.
    """
    # 1. Fetch all other claimed/verified builders
    candidates = db.query(User).filter(
        User.id != primary_user.id,
        User.tier.in_(["HIGH", "REVIEW"])
    ).all()

    if len(candidates) < 2:
        # Fallback to any builders if not enough verified ones
        candidates = db.query(User).filter(User.id != primary_user.id).all()

    if len(candidates) < 2:
        # Not enough builders in database to form a team
        return {
            "primary_builder": primary_user,
            "teammate_1": None,
            "teammate_2": None,
            "synergy_score": 50.0,
            "shared_languages": [],
            "factions_represented": [primary_user.classification or "Fullstack"]
        }

    p_traits = {
        "design": primary_user.cognitive_design or 50,
        "execution": primary_user.cognitive_execution or 50,
        "research": primary_user.cognitive_research or 50,
        "aesthetics": primary_user.cognitive_aesthetics or 50,
        "rigor": primary_user.cognitive_rigor or 50
    }

    # Helper to calculate complementary score for Teammate 1
    # We want a candidate that is extremely strong where the primary user is weakest.
    best_candidate_1 = None
    best_score_1 = -1

    for c in candidates:
        c_traits = {
            "design": c.cognitive_design or 50,
            "execution": c.cognitive_execution or 50,
            "research": c.cognitive_research or 50,
            "aesthetics": c.cognitive_aesthetics or 50,
            "rigor": c.cognitive_rigor or 50
        }
        # Weighted traits complement score
        score = sum((100 - p_traits[k]) * c_traits[k] for k in p_traits.keys())
        if score > best_score_1:
            best_score_1 = score
            best_candidate_1 = c

    # Remove selected candidate from candidates list
    remaining_candidates = [c for c in candidates if c.id != best_candidate_1.id]

    # Helper to calculate combined coverage for Teammate 2
    # We want to select Teammate 2 to maximize the combined max traits of the 3-builder squad.
    best_candidate_2 = None
    best_combined_coverage = -1

    t1_traits = {
        "design": best_candidate_1.cognitive_design or 50,
        "execution": best_candidate_1.cognitive_execution or 50,
        "research": best_candidate_1.cognitive_research or 50,
        "aesthetics": best_candidate_1.cognitive_aesthetics or 50,
        "rigor": best_candidate_1.cognitive_rigor or 50
    }

    for c in remaining_candidates:
        c_traits = {
            "design": c.cognitive_design or 50,
            "execution": c.cognitive_execution or 50,
            "research": c.cognitive_research or 50,
            "aesthetics": c.cognitive_aesthetics or 50,
            "rigor": c.cognitive_rigor or 50
        }
        # Total combined coverage sum
        combined_coverage = sum(max(p_traits[k], t1_traits[k], c_traits[k]) for k in p_traits.keys())
        if combined_coverage > best_combined_coverage:
            best_combined_coverage = combined_coverage
            best_candidate_2 = c

    # Calculate final synergy score percentage based on maximum possible coverage
    # Max possible combined traits score is 500 (100 * 5)
    synergy_score = round((best_combined_coverage / 500.0) * 100, 1)

    # Resolve shared programming languages
    p_lang = {us.skill.name for us in primary_user.skills} if primary_user.skills else {primary_user.strongest_language}
    t1_lang = {us.skill.name for us in best_candidate_1.skills} if best_candidate_1.skills else {best_candidate_1.strongest_language}
    t2_lang = {us.skill.name for us in best_candidate_2.skills} if best_candidate_2.skills else {best_candidate_2.strongest_language}

    # Intersections & unions
    shared_languages = list(p_lang.union(t1_lang).union(t2_lang))
    
    # Restrict to primary developer skills/languages for readable listing (cap at 4)
    shared_languages = [l for l in shared_languages if l][:4]

    factions = list({
        primary_user.classification or "Fullstack Developer",
        best_candidate_1.classification or "Fullstack Developer",
        best_candidate_2.classification or "Fullstack Developer"
    })

    return {
        "primary_builder": primary_user,
        "teammate_1": best_candidate_1,
        "teammate_2": best_candidate_2,
        "synergy_score": min(99.0, max(65.0, synergy_score)),
        "shared_languages": shared_languages,
        "factions_represented": factions
    }
