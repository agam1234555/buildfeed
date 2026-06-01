from sqlalchemy.orm import Session
from app.models.db_models import AIReview, User, Repository
import uuid
from datetime import datetime

CRITIQUES = [
    {
        "grade": "A-",
        "critique": {
            "summary": "Elegant high-performance structure utilizing robust thread patterns.",
            "bottlenecks": "Observed high memory allocation rates in internal queue channels, stressing the garbage collector.",
            "recommendations": "1. Implement sync.Pool buffer pools to recycle task payloads. 2. Add structural telemetry wrappers around transaction contexts."
        }
    },
    {
        "grade": "B+",
        "critique": {
            "summary": "Vibrant PyTorch training architecture with excellent neural transfer layers.",
            "bottlenecks": "Synchronous tensor transformations on the main loop block execution pipelines during GPU transfers.",
            "recommendations": "1. Leverage dataloader multiprocessing and set pin_memory=True. 2. Optimize CUDA padding dimensions to align with memory grids."
        }
    },
    {
        "grade": "A",
        "critique": {
            "summary": "Highly scaleable asynchronous routing layer using FastAPI modules.",
            "bottlenecks": "Nested SQLite queries during bulk streaming operations trigger locking states under heavy WS traffic.",
            "recommendations": "1. Upgrade database driver connection timeout limits. 2. Implement batch INSERT commits using SQLAlchemy bulk execution structures."
        }
    },
    {
        "grade": "A+",
        "critique": {
            "summary": "State-of-the-art declarative frontend layout architecture with perfect reactivity.",
            "bottlenecks": "Redundant layout recalculations detected under aggressive animation dispatching.",
            "recommendations": "1. Implement custom Equatable view state nodes to drop unnecessary renders. 2. Consolidate layout calculations into static views."
        }
    }
]

def generate_structural_peer_review(db: Session, user: User, repo: Repository) -> AIReview:
    """
    Simulates compiling a terminal-themed structural codebase code review for a builder project.
    Persists the critique to the database and returns it.
    """
    existing = db.query(AIReview).filter(
        AIReview.user_id == user.id,
        AIReview.repository_id == repo.id
    ).first()
    
    if existing:
        return existing
        
    n = repo.name.lower()
    if "task" in n or "distributed" in n:
        tpl = CRITIQUES[0]
    elif "style" in n or "transfer" in n or "neural" in n or "transformer" in n:
        tpl = CRITIQUES[1]
    elif "feed" in n or "api" in n or "backend" in n:
        tpl = CRITIQUES[2]
    else:
        tpl = CRITIQUES[3]
        
    review = AIReview(
        id=str(uuid.uuid4()),
        user_id=user.id,
        repository_id=repo.id,
        code_grade=tpl["grade"],
        structural_critique=tpl["critique"],
        created_at=datetime.utcnow()
    )
    
    db.add(review)
    db.commit()
    db.refresh(review)
    return review
