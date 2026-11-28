from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from core.config import settings
from database import init_db
from routers import auth, chat, tasks, calendar, memory, documents, analytics
import json
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("aura")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 AURA Backend starting up...")
    await init_db()
    logger.info("✅ Database initialized")
    yield
    logger.info("👋 AURA Backend shutting down...")


app = FastAPI(
    title="AURA API",
    description="Autonomous Understanding & Responsive Assistant — Backend API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "https://aura-frontend-runj.onrender.com",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"https://.*\.(onrender\.com|vercel\.app|netlify\.app)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(chat.router, prefix="/api/chat", tags=["AI Chat"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(calendar.router, prefix="/api/calendar", tags=["Calendar"])
app.include_router(memory.router, prefix="/api/memory", tags=["Memory"])
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])


@app.get("/")
async def root():
    return {
        "name": "AURA API",
        "version": "1.0.0",
        "status": "operational",
        "message": "Autonomous Understanding & Responsive Assistant",
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "version": settings.APP_VERSION}


# WebSocket for real-time AI streaming
class ConnectionManager:
    def __init__(self):
        self.active: dict[str, WebSocket] = {}

    async def connect(self, ws: WebSocket, user_id: str):
        await ws.accept()
        self.active[user_id] = ws

    def disconnect(self, user_id: str):
        self.active.pop(user_id, None)

    async def send(self, user_id: str, message: dict):
        ws = self.active.get(user_id)
        if ws:
            await ws.send_text(json.dumps(message))


manager = ConnectionManager()


@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)

            if msg.get("type") == "chat":
                from agents.orchestrator import orchestrate
                response = await orchestrate(
                    message=msg.get("message", ""),
                    user_id=int(user_id),
                    history=msg.get("history", []),
                    stream=False,
                )
                await manager.send(user_id, {"type": "response", "content": response})

    except WebSocketDisconnect:
        manager.disconnect(user_id)
