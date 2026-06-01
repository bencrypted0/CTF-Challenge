import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://mongo:27017")
MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", "ctf_portal")
JWT_SECRET = os.environ.get("JWT_SECRET")  # No default
if not JWT_SECRET:
    raise ValueError("JWT_SECRET environment variable is required")
JWT_EXPIRE_HOURS = int(os.environ.get("JWT_EXPIRE_HOURS", "24"))
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "changeme123")
INTERNAL_SECRET = os.environ.get("INTERNAL_SECRET", "change_this_secret")
RESET_INTERVAL_HOURS = int(os.environ.get("RESET_INTERVAL_HOURS", "4"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
