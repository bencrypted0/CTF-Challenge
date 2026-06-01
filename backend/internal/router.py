from fastapi import APIRouter, Header, HTTPException
from config import INTERNAL_SECRET
from timer.scheduler import reset_timer, get_timer_info

router = APIRouter(prefix="/api/internal", tags=["internal"])


@router.post("/reset-timer")
async def internal_reset_timer(x_internal_secret: str = Header(None, alias="X-Internal-Secret")):
    if x_internal_secret != INTERNAL_SECRET:
        # Return 401 with no extra detail
        raise HTTPException(status_code=401)
    
    reset_timer()
    return {"message": "Timer reset", **get_timer_info()}
