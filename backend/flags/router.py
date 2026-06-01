from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
from bson import ObjectId
from auth.utils import get_current_user
from flags.models import FlagSubmission
from database import flags_collection, submissions_collection, users_collection
from websocket.manager import manager
from leaderboard.router import get_leaderboard_data

router = APIRouter(prefix="/api/flags", tags=["flags"])


@router.post("/submit")
async def submit_flag(submission: FlagSubmission, user: dict = Depends(get_current_user)):
    flag = await flags_collection.find_one({"flag_string": submission.flag_string})

    if flag:
        # Check for duplicate correct submission
        existing = await submissions_collection.find_one({
            "user_id": user["_id"],
            "flag_id": str(flag["_id"]),
            "is_correct": True,
        })
        if existing:
            raise HTTPException(status_code=400, detail="You have already submitted this flag")

        # Record correct submission
        now = datetime.now(timezone.utc)
        submission_doc = {
            "user_id": user["_id"],
            "username": user["username"],
            "flag_id": str(flag["_id"]),
            "flag_name": flag["flag_name"],
            "flag_string": submission.flag_string,
            "points_awarded": flag["points_value"],
            "is_correct": True,
            "submitted_at": now,
        }
        await submissions_collection.insert_one(submission_doc)

        # Update user stats
        await users_collection.update_one(
            {"_id": ObjectId(user["_id"])},
            {
                "$inc": {
                    "total_points": flag["points_value"],
                    "flags_captured": 1,
                },
                "$set": {
                    "last_submission_at": now,
                },
            },
        )

        # Broadcast leaderboard update
        leaderboard_data = await get_leaderboard_data()
        await manager.broadcast({
            "event": "leaderboard_update",
            "data": leaderboard_data,
        })

        # If grand flag, broadcast special event
        if flag.get("is_grand_flag", False):
            await manager.broadcast({
                "event": "grand_flag_captured",
                "data": {
                    "username": user["username"],
                    "flag_name": flag["flag_name"],
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            })

        return {
            "message": "Correct flag!",
            "points_awarded": flag["points_value"],
            "flag_name": flag["flag_name"],
        }
    else:
        # Record incorrect submission
        submission_doc = {
            "user_id": user["_id"],
            "username": user["username"],
            "flag_id": None,
            "flag_name": None,
            "flag_string": submission.flag_string,
            "points_awarded": 0,
            "is_correct": False,
            "submitted_at": datetime.now(timezone.utc),
        }
        await submissions_collection.insert_one(submission_doc)

        raise HTTPException(status_code=400, detail="Incorrect flag")


@router.get("/submitted")
async def get_submitted_flags(user: dict = Depends(get_current_user)):
    cursor = submissions_collection.find({
        "user_id": user["_id"],
        "is_correct": True,
    })
    submitted = []
    async for sub in cursor:
        # Look up the flag to get domain info
        flag = await flags_collection.find_one({"_id": ObjectId(sub["flag_id"])}) if sub.get("flag_id") else None
        submitted.append({
            "flag_name": sub["flag_name"],
            "points_value": sub["points_awarded"],
            "domain": flag["domain"] if flag else "Unknown",
            "submitted_at": sub["submitted_at"].isoformat() if sub.get("submitted_at") else None,
        })
    return submitted
