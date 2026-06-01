from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from config import CORS_ORIGINS, RESET_INTERVAL_HOURS
from auth.router import router as auth_router
from flags.router import router as flags_router
from leaderboard.router import router as leaderboard_router
from timer.router import router as timer_router
from admin.router import router as admin_router
from internal.router import router as internal_router
from seed import seed_database
from timer.scheduler import init_timer
from websocket.manager import manager

app = FastAPI(title="CTF Portal API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(flags_router)
app.include_router(leaderboard_router)
app.include_router(timer_router)
app.include_router(admin_router)
app.include_router(internal_router)


# WebSocket at root /ws/leaderboard (not under /api prefix)
@app.websocket("/ws/leaderboard")
async def ws_leaderboard(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


@app.on_event("startup")
async def startup_event():
    await seed_database()
    init_timer(RESET_INTERVAL_HOURS)
    print(f"[STARTUP] Timer initialized with {RESET_INTERVAL_HOURS}h interval.")


@app.get("/")
async def root():
    return {"message": "CTF Portal API"}

