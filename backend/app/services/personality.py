import logging
from typing import List
from sqlalchemy.orm import Session
from app.models.db_models import User, Repository

logger = logging.getLogger(__name__)

class PersonalityService:
    @staticmethod
    def infer_builder_personality(db: Session, builder: User, commit_updates: bool = True) -> dict:
        """
        Dynamically analyzes a builder's repository signals, commit rates, active days,
        and language distributions to infer:
        1. Five Cognitive Capability Scores: Design, Execution, Research, Aesthetics, Rigor
        2. A specialized Engineering Archetype Name (e.g. Distributed Architect, AI Infrastructure)
        3. A custom, high-fidelity narrative synthesis (archetype_summary) describing their style.
        """
        repos = builder.repositories
        
        # 1. Base Scores (Starting at default 55)
        design = 55
        execution = 55
        research = 55
        aesthetics = 55
        rigor = 55
        
        # Gather languages and metrics
        languages = {}
        total_repo_stars = 0
        total_forks = 0
        avg_quality_score = 0.0
        
        if repos:
            stars_sum = 0
            forks_sum = 0
            quality_sum = 0.0
            
            for repo in repos:
                stars_sum += repo.stars
                forks_sum += repo.forks
                quality_sum += repo.quality_score
                
                # Aggregate languages
                if repo.languages:
                    for lang, size in repo.languages.items():
                        languages[lang] = languages.get(lang, 0) + size
                        
            total_repo_stars = stars_sum
            total_forks = forks_sum
            avg_quality_score = quality_sum / len(repos) if len(repos) > 0 else 0.0

        # Sort languages by volume
        sorted_langs = sorted(languages.items(), key=lambda x: x[1], reverse=True)
        primary_lang = sorted_langs[0][0] if sorted_langs else builder.strongest_language or "Python"

        # 2. Adjust scores based on Primary Language
        if primary_lang in ["Go", "Rust", "C++", "C"]:
            design += 25
            rigor += 20
            research += 15
            aesthetics -= 15
        elif primary_lang in ["Python", "Jupyter Notebook", "R"]:
            research += 28
            design += 10
            rigor += 10
            aesthetics -= 10
        elif primary_lang in ["TypeScript", "JavaScript", "HTML", "CSS", "Vue"]:
            aesthetics += 32
            execution += 15
            research -= 15
            rigor += 5
        elif primary_lang in ["Java", "C#", "Kotlin", "Swift"]:
            design += 20
            rigor += 18
            aesthetics += 5

        # 3. Adjust based on commit frequency and active days (Execution Speed)
        if builder.active_days > 0:
            commits_per_day = builder.total_commits / builder.active_days
            if commits_per_day > 8:
                execution += 30
                rigor -= 5  # "Move fast, break things" penalty
            elif commits_per_day > 4:
                execution += 20
                rigor += 10
            else:
                execution += 10
                rigor += 15  # Slow and steady, highly rigorous
        else:
            execution += 5

        # 4. Adjust based on stars, forks, and quality scores (Design & Rigor)
        if total_repo_stars > 100 or total_forks > 30:
            design += 12
            research += 10
        if avg_quality_score > 85.0:
            rigor += 15
            design += 10
        elif avg_quality_score > 70.0:
            rigor += 8

        # 5. Cap scores between 40 and 99
        design = max(40, min(99, int(design)))
        execution = max(40, min(99, int(execution)))
        research = max(40, min(99, int(research)))
        aesthetics = max(40, min(99, int(aesthetics)))
        rigor = max(40, min(99, int(rigor)))

        # 6. Classify Archetype
        archetype = "Systems Engineer"
        summary = ""
        
        # Check profiles
        scores_map = {
            "design": design,
            "execution": execution,
            "research": research,
            "aesthetics": aesthetics,
            "rigor": rigor
        }
        
        highest_capability = max(scores_map, key=scores_map.get)
        
        if highest_capability == "research" and primary_lang == "Python":
            archetype = "AI Infrastructure & ML Systems"
            summary = (
                f"An exceptional neural pipeline developer who operates at the bleeding edge of AI research. "
                f"Specializes in {primary_lang} and high-fidelity model orchestrations. Pushes the boundaries of ML "
                f"reproducibility with comprehensive model-layer testing and a mathematical approach to hyperparameter optimization."
            )
        elif highest_capability == "design" and primary_lang in ["Go", "Rust", "C++"]:
            archetype = "Distributed Architectures & Web"
            summary = (
                f"A methodical systems designer focused on high-throughput backend services and performant tooling. "
                f"Leverages the concurrency strengths of {primary_lang} to construct self-healing data layers, low-latency APIs, "
                f"and robust system runtimes. Highly disciplined in avoiding technical debt."
            )
        elif highest_capability == "research" and primary_lang in ["C++", "Java"]:
            archetype = "Systems Engineering & Core Algorithms"
            summary = (
                f"An algorithmic maven whose coding signature represents pure mathematical efficiency. "
                f"Thrives in competitive programming environments and complex graph architectures. "
                f"Writes highly optimized {primary_lang} routines that treat memory and CPU cycles as precious commodities."
            )
        elif highest_capability == "aesthetics":
            archetype = "Holographic UX & Fullstack"
            summary = (
                f"A creative product developer who bridges the gap between state-of-the-art backend systems and rich "
                f"interactive aesthetics. Crafts gorgeous client interfaces in {primary_lang} that boast fluid micro-animations "
                f"and custom-engineered layout schemes. Obsessed with perfect visual rendering."
            )
        elif highest_capability == "rigor":
            archetype = "Reliability & Core Kernel DevOps"
            summary = (
                f"A quality assurance architect who believes untested code is broken by default. "
                f"Builds highly resilient automation environments and CI/CD pipelines in {primary_lang}. "
                f"Obsessed with strict static analysis, complete test coverage, and bulletproof runtime configurations."
            )
        else:
            # Fallback based on strongest language
            if primary_lang in ["Go", "Rust"]:
                archetype = "Distributed Architectures & Web"
                summary = f"A systems-minded builder utilizing {primary_lang} to create fast, scalable, and memory-safe backend interfaces."
            elif primary_lang == "Python":
                archetype = "AI Infrastructure & ML Systems"
                summary = f"A data scientist and pipeline engineer building robust analytics layers and intelligence models in {primary_lang}."
            else:
                archetype = "Systems Engineering & Core Algorithms"
                summary = f"A versatile builder focused on core algorithm architectures, database integrations, and robust system scripts using {primary_lang}."

        # Update DB fields
        builder.cognitive_design = design
        builder.cognitive_execution = execution
        builder.cognitive_research = research
        builder.cognitive_aesthetics = aesthetics
        builder.cognitive_rigor = rigor
        builder.archetype_summary = summary
        builder.classification = archetype

        if commit_updates:
            try:
                db.commit()
                db.refresh(builder)
            except Exception as e:
                db.rollback()
                logger.error(f"Failed to save inferred personality for builder {builder.github_username}: {e}")

        return {
            "cognitive_design": design,
            "cognitive_execution": execution,
            "cognitive_research": research,
            "cognitive_aesthetics": aesthetics,
            "cognitive_rigor": rigor,
            "archetype": archetype,
            "summary": summary
        }

personality_service = PersonalityService()
