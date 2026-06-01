from motor.motor_asyncio import AsyncIOMotorClient
from config import MONGO_URL, MONGO_DB_NAME

client = AsyncIOMotorClient(MONGO_URL)
db = client[MONGO_DB_NAME]

users_collection = db["users"]
flags_collection = db["flags"]
submissions_collection = db["submissions"]
