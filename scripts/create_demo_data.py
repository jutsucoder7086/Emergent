import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime, timezone
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_demo_data():
    print("Creating demo users and transactions...")
    
    # Create User 1
    user1_id = str(datetime.now(timezone.utc).timestamp())
    user1 = {
        "id": user1_id,
        "email": "demo1@example.com",
        "name": "John Doe",
        "gender": "male",
        "hashed_password": pwd_context.hash("password123"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Create User 2
    await asyncio.sleep(0.01)  # Small delay to ensure unique IDs
    user2_id = str(datetime.now(timezone.utc).timestamp())
    user2 = {
        "id": user2_id,
        "email": "demo2@example.com",
        "name": "Jane Smith",
        "gender": "female",
        "hashed_password": pwd_context.hash("password123"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Clear existing demo users
    await db.users.delete_many({"email": {"$in": ["demo1@example.com", "demo2@example.com"]}})
    
    # Insert users
    await db.users.insert_many([user1, user2])
    print(f"✓ Created users: {user1['email']}, {user2['email']}")
    
    # Clear existing transactions for demo users
    await db.transactions.delete_many({"user_id": {"$in": [user1_id, user2_id]}})
    
    # User 1 Transactions (January 2026)
    user1_transactions = [
        {"id": f"{user1_id}_1", "user_id": user1_id, "type": "income", "amount": 50000, "category": "Salary", "description": "Monthly salary", "date": "2026-01-01", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_2", "user_id": user1_id, "type": "income", "amount": 15000, "category": "Freelance", "description": "Website project", "date": "2026-01-05", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_3", "user_id": user1_id, "type": "expense", "amount": 8000, "category": "Food", "description": "Groceries and dining", "date": "2026-01-03", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_4", "user_id": user1_id, "type": "expense", "amount": 3500, "category": "Transport", "description": "Fuel and maintenance", "date": "2026-01-07", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_5", "user_id": user1_id, "type": "expense", "amount": 12000, "category": "Bills", "description": "Rent payment", "date": "2026-01-10", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_6", "user_id": user1_id, "type": "expense", "amount": 2500, "category": "Entertainment", "description": "Movie and dinner", "date": "2026-01-12", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_7", "user_id": user1_id, "type": "expense", "amount": 5000, "category": "Shopping", "description": "Clothes and accessories", "date": "2026-01-15", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_8", "user_id": user1_id, "type": "expense", "amount": 4000, "category": "Healthcare", "description": "Medical checkup", "date": "2026-01-18", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_9", "user_id": user1_id, "type": "income", "amount": 5000, "category": "Gift", "description": "Birthday gift from parents", "date": "2026-01-20", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user1_id}_10", "user_id": user1_id, "type": "expense", "amount": 1500, "category": "Bills", "description": "Electricity bill", "date": "2026-01-22", "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    
    # User 2 Transactions (December 2025)
    user2_transactions = [
        {"id": f"{user2_id}_1", "user_id": user2_id, "type": "income", "amount": 45000, "category": "Salary", "description": "Monthly salary", "date": "2025-12-01", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_2", "user_id": user2_id, "type": "income", "amount": 20000, "category": "Business", "description": "Consulting work", "date": "2025-12-05", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_3", "user_id": user2_id, "type": "expense", "amount": 6000, "category": "Food", "description": "Monthly groceries", "date": "2025-12-03", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_4", "user_id": user2_id, "type": "expense", "amount": 2000, "category": "Transport", "description": "Public transport", "date": "2025-12-06", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_5", "user_id": user2_id, "type": "expense", "amount": 15000, "category": "Bills", "description": "Rent and utilities", "date": "2025-12-08", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_6", "user_id": user2_id, "type": "expense", "amount": 8000, "category": "Shopping", "description": "Christmas shopping", "date": "2025-12-15", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_7", "user_id": user2_id, "type": "expense", "amount": 3000, "category": "Entertainment", "description": "Year-end party", "date": "2025-12-20", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_8", "user_id": user2_id, "type": "expense", "amount": 2500, "category": "Healthcare", "description": "Medicine", "date": "2025-12-10", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_9", "user_id": user2_id, "type": "income", "amount": 10000, "category": "Investment", "description": "Stock dividend", "date": "2025-12-25", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": f"{user2_id}_10", "user_id": user2_id, "type": "expense", "amount": 4000, "category": "Education", "description": "Online course", "date": "2025-12-28", "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    
    # Insert transactions
    await db.transactions.insert_many(user1_transactions)
    await db.transactions.insert_many(user2_transactions)
    
    print(f"✓ Created {len(user1_transactions)} transactions for {user1['name']} (January 2026)")
    print(f"✓ Created {len(user2_transactions)} transactions for {user2['name']} (December 2025)")
    print("\n=== Demo Credentials ===")
    print(f"User 1: {user1['email']} / password123")
    print(f"User 2: {user2['email']} / password123")
    print("========================")

if __name__ == "__main__":
    asyncio.run(create_demo_data())