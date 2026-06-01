from datetime import datetime, timezone
from database import users_collection, flags_collection
from auth.utils import hash_password
from config import ADMIN_USERNAME, ADMIN_PASSWORD

SAMPLE_FLAGS = []


async def seed_database():
    # Create admin user if not exists
    admin = await users_collection.find_one({"username": ADMIN_USERNAME})
    if not admin:
        admin_doc = {
            "username": ADMIN_USERNAME,
            "password": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "total_points": 0,
            "flags_captured": 0,
            "created_at": datetime.now(timezone.utc),
            "last_submission_at": None,
        }
        await users_collection.insert_one(admin_doc)
        print(f"[SEED] Admin user '{ADMIN_USERNAME}' created.")
    else:
        if admin.get("role") != "admin":
            await users_collection.update_one(
                {"_id": admin["_id"]},
                {"$set": {"role": "admin"}}
            )
            print(f"[SEED] Admin user '{ADMIN_USERNAME}' already exists. Force-updated role to 'admin'.")
        else:
            print(f"[SEED] Admin user '{ADMIN_USERNAME}' already exists with correct role.")

    # Seed flags if collection is empty
    flag_count = await flags_collection.count_documents({})
    if flag_count == 0 and SAMPLE_FLAGS:
        await flags_collection.insert_many(SAMPLE_FLAGS)
        print(f"[SEED] Inserted {len(SAMPLE_FLAGS)} sample flags.")
    else:
        print(f"[SEED] Flags collection has {flag_count} flags, skipping seed.")
