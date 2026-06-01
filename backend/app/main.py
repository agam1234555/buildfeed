from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import logging
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.ws_manager import ws_manager
from app.routers import builders, repositories, analytics, auth, recruiting
from app.routers.builders import simulate_builder_activity

logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="BuildFeed Verified Student Builder Ecosystem MVP Backend API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Set up CORS middleware
origins = settings.get_cors_origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Connect routers
app.include_router(builders.router, prefix=settings.API_V1_STR)
app.include_router(repositories.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(recruiting.router, prefix=settings.API_V1_STR)

@app.get("/")
def home():
    return {
        "status": "online",
        "project": settings.PROJECT_NAME,
        "version": "1.0.0",
        "documentation": "/docs"
    }

@app.websocket("/api/ws/activity")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket connection endpoint to subscribe to real-time builder activities."""
    await ws_manager.connect(websocket)
    try:
        while True:
            # Maintain connection and listen for any client messages
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket exception: {e}")
        ws_manager.disconnect(websocket)

async def periodic_activity_simulator():
    """Background task that runs a loop to periodically simulate new builder commits and activities."""
    logger.info("Starting background activity simulation loop...")
    await asyncio.sleep(10)  # Wait for DB migrations/seeding to settle
    while True:
        try:
            db = SessionLocal()
            try:
                await simulate_builder_activity(db)
            except Exception as ex:
                logger.error(f"[Simulator] Error in periodic simulation tick: {ex}")
            finally:
                db.close()
        except Exception as e:
            logger.error(f"[Simulator] Session creation failed: {e}")
        await asyncio.sleep(12)  # Tick every 12 seconds

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(periodic_activity_simulator())

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)

