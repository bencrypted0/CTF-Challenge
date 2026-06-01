from fastapi import APIRouter
from database import users_collection, submissions_collection, flags_collection

router = APIRouter(prefix="/api", tags=["leaderboard"])


async def get_leaderboard_data() -> list:
    """Helper function to build leaderboard data, used by both the GET endpoint and flag submission broadcast."""
    cursor = users_collection.find({"role": {"$ne": "admin"}}).sort([
        ("total_points", -1),
        ("last_submission_at", 1),
    ])

    # Get all grand flag IDs
    grand_flags = []
    async for flag in flags_collection.find({"is_grand_flag": True}):
        grand_flags.append(str(flag["_id"]))

    leaderboard = []
    rank = 1
    async for user in cursor:
        user_id = str(user["_id"])

        # Check if user has captured a grand flag
        has_grand_flag = False
        if grand_flags:
            grand_submission = await submissions_collection.find_one({
                "user_id": user_id,
                "flag_id": {"$in": grand_flags},
                "is_correct": True,
            })
            has_grand_flag = grand_submission is not None

        leaderboard.append({
            "rank": rank,
            "username": user["username"],
            "total_points": user["total_points"],
            "flags_captured": user["flags_captured"],
            "last_submission_at": user["last_submission_at"].isoformat() if user.get("last_submission_at") else None,
            "has_grand_flag": has_grand_flag,
        })
        rank += 1

    return leaderboard


@router.get("/leaderboard")
async def get_leaderboard():
    return await get_leaderboard_data()

