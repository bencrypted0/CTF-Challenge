from fastapi import APIRouter, HTTPException, Response, Depends
from datetime import datetime, timezone
from auth.models import UserRegister, UserLogin
from auth.utils import hash_password, verify_password, create_access_token, get_current_user
from database import users_collection

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register")
async def register(user: UserRegister):
    existing = await users_collection.find_one({"username": user.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")

    user_doc = {
        "username": user.username,
        "password": hash_password(user.password),
        "role": "user",
        "total_points": 0,
        "flags_captured": 0,
        "created_at": datetime.now(timezone.utc),
        "last_submission_at": None,
    }
    await users_collection.insert_one(user_doc)
    return {"message": "User registered successfully"}


@router.post("/login")
async def login(user: UserLogin, response: Response):
    db_user = await users_collection.find_one({"username": user.username})
    if not db_user or not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": db_user["username"]})

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=86400,
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "user": {
            "username": db_user["username"],
            "role": db_user["role"],
            "total_points": db_user["total_points"],
            "flags_captured": db_user["flags_captured"],
        },
    }


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token")
    return {"message": "Logged out successfully"}


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "username": user["username"],
        "role": user["role"],
        "total_points": user["total_points"],
        "flags_captured": user["flags_captured"],
    }
