from typing import Dict, Any

def parse_repository_blueprint_nodes(repo_name: str) -> Dict[str, Any]:
    """
    Simulates a file dependency mapper that parses package imports and returns a JSON graph
    containing file nodes and link relationships (imports) for the interactive frontend view.
    """
    n = repo_name.lower()
    
    if "task" in n or "distributed" in n:  # Systems / Go
        nodes = [
            {"id": "main.go", "size": "4.2KB", "type": "entrypoint", "imports": 3},
            {"id": "config/config.go", "size": "2.8KB", "type": "config", "imports": 0},
            {"id": "queue/broker.go", "size": "8.5KB", "type": "module", "imports": 1},
            {"id": "queue/worker.go", "size": "12.2KB", "type": "module", "imports": 2},
            {"id": "utils/logger.go", "size": "1.5KB", "type": "util", "imports": 0}
        ]
        links = [
            {"source": "main.go", "target": "config/config.go"},
            {"source": "main.go", "target": "queue/broker.go"},
            {"source": "queue/broker.go", "target": "utils/logger.go"},
            {"source": "queue/worker.go", "target": "queue/broker.go"},
            {"source": "queue/worker.go", "target": "utils/logger.go"}
        ]
    elif "style" in n or "transfer" in n or "neural" in n or "transformer" in n:  # PyTorch ML
        nodes = [
            {"id": "train.py", "size": "14.5KB", "type": "entrypoint", "imports": 4},
            {"id": "models/transformer.py", "size": "24.1KB", "type": "module", "imports": 2},
            {"id": "utils/dataset.py", "size": "6.8KB", "type": "module", "imports": 1},
            {"id": "config.json", "size": "1.2KB", "type": "config", "imports": 0},
            {"id": "inference.py", "size": "5.4KB", "type": "entrypoint", "imports": 2}
        ]
        links = [
            {"source": "train.py", "target": "models/transformer.py"},
            {"source": "train.py", "target": "utils/dataset.py"},
            {"source": "inference.py", "target": "models/transformer.py"},
            {"source": "models/transformer.py", "target": "utils/dataset.py"}
        ]
    elif "feed" in n or "api" in n or "backend" in n:  # FastAPI Python
        nodes = [
            {"id": "app/main.py", "size": "2.5KB", "type": "entrypoint", "imports": 3},
            {"id": "app/core/config.py", "size": "1.8KB", "type": "config", "imports": 0},
            {"id": "app/models/db_models.py", "size": "9.2KB", "type": "model", "imports": 1},
            {"id": "app/routers/builders.py", "size": "6.4KB", "type": "router", "imports": 2},
            {"id": "app/core/database.py", "size": "0.6KB", "type": "db", "imports": 0}
        ]
        links = [
            {"source": "app/main.py", "target": "app/core/config.py"},
            {"source": "app/main.py", "target": "app/routers/builders.py"},
            {"source": "app/routers/builders.py", "target": "app/models/db_models.py"},
            {"source": "app/models/db_models.py", "target": "app/core/database.py"}
        ]
    else:  # React Frontends
        nodes = [
            {"id": "src/app/page.tsx", "size": "18.2KB", "type": "page", "imports": 3},
            {"id": "src/components/navbar.tsx", "size": "4.5KB", "type": "component", "imports": 1},
            {"id": "src/lib/api.ts", "size": "8.9KB", "type": "util", "imports": 0},
            {"id": "package.json", "size": "1.4KB", "type": "config", "imports": 0}
        ]
        links = [
            {"source": "src/app/page.tsx", "target": "src/components/navbar.tsx"},
            {"source": "src/app/page.tsx", "target": "src/lib/api.ts"},
            {"source": "src/components/navbar.tsx", "target": "src/lib/api.ts"}
        ]
        
    return {
        "repo_name": repo_name,
        "nodes": nodes,
        "links": links
    }
