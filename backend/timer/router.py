from fastapi import APIRouter
from timer.scheduler import get_timer_info

router = APIRouter(prefix="/api/timer", tags=["timer"])


@router.get("/next-reset")
async def next_reset():
    return get_timer_info()
