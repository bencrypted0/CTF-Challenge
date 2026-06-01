from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from auth.utils import require_admin
from flags.models import FlagCreate
from database import users_collection, submissions_collection, flags_collection
from timer.scheduler import reset_timer, get_timer_info

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/users")
async def list_users(user: dict = Depends(require_admin)):
    cursor = users_collection.find()
    users = []
    async for u in cursor:
        users.append({
            "id": str(u["_id"]),
            "username": u["username"],
            "role": u["role"],
            "total_points": u["total_points"],
            "flags_captured": u["flags_captured"],
            "created_at": u["created_at"].isoformat() if u.get("created_at") else None,
            "last_submission_at": u["last_submission_at"].isoformat() if u.get("last_submission_at") else None,
        })
    return users


@router.get("/submissions")
async def list_submissions(user: dict = Depends(require_admin)):
    cursor = submissions_collection.find().sort("submitted_at", -1)
    submissions = []
    async for s in cursor:
        submissions.append({
            "id": str(s["_id"]),
            "user_id": s.get("user_id"),
            "username": s.get("username"),
            "flag_id": s.get("flag_id"),
            "flag_name": s.get("flag_name"),
            "flag_string_attempted": s.get("flag_string"),
            "points_awarded": s.get("points_awarded", 0),
            "is_correct": s.get("is_correct", False),
            "submitted_at": s["submitted_at"].isoformat() if s.get("submitted_at") else None,
        })
    return submissions


@router.get("/flags")
async def list_flags(user: dict = Depends(require_admin)):
    cursor = flags_collection.find()
    flags = []
    async for f in cursor:
        flags.append({
            "id": str(f["_id"]),
            "name": f["flag_name"],
            "flag_name": f["flag_name"],
            "flag_value": f["flag_string"],
            "flag_string": f["flag_string"],
            "domain": f["domain"],
            "points": f["points_value"],
            "points_value": f["points_value"],
            "is_grand": f.get("is_grand_flag", False),
            "is_grand_flag": f.get("is_grand_flag", False),
        })
    return flags


@router.post("/flags")
async def create_flag(flag: FlagCreate, user: dict = Depends(require_admin)):
    flag_doc = {
        "flag_name": flag.flag_name,
        "flag_string": flag.flag_string,
        "points_value": flag.points_value,
        "domain": flag.domain,
        "is_grand_flag": flag.is_grand_flag,
    }
    result = await flags_collection.insert_one(flag_doc)
    return {"message": "Flag created", "flag_id": str(result.inserted_id)}


@router.delete("/flags/{flag_id}")
async def delete_flag(flag_id: str, user: dict = Depends(require_admin)):
    try:
        obj_id = ObjectId(flag_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid flag ID")

    result = await flags_collection.delete_one({"_id": obj_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Flag not found")
    return {"message": "Flag deleted"}


@router.post("/reset-timer")
async def admin_reset_timer(user: dict = Depends(require_admin)):
    reset_timer()
    return {"message": "Timer reset", **get_timer_info()}
