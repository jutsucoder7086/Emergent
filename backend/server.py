from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone
from fastapi.responses import StreamingResponse
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(datetime.now(timezone.utc).timestamp()))
    type: Literal["income", "expense"]
    amount: float
    category: str
    description: Optional[str] = ""
    date: str  # ISO date string
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    type: Literal["income", "expense"]
    amount: float
    category: str
    description: Optional[str] = ""
    date: str

class MonthlySummary(BaseModel):
    total_income: float
    total_expense: float
    net_balance: float
    transaction_count: int

class CategoryBreakdown(BaseModel):
    category: str
    total: float
    count: int
    type: str

# Routes
@api_router.get("/")
async def root():
    return {"message": "Finance Tracker API"}

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction: TransactionCreate):
    trans_obj = Transaction(**transaction.model_dump())
    doc = trans_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.transactions.insert_one(doc)
    return trans_obj

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(month: Optional[str] = None, year: Optional[str] = None):
    query = {}
    
    # Filter by month and year if provided
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    
    for trans in transactions:
        if isinstance(trans.get('created_at'), str):
            trans['created_at'] = datetime.fromisoformat(trans['created_at'])
    
    return transactions

@api_router.put("/transactions/{transaction_id}", response_model=Transaction)
async def update_transaction(transaction_id: str, transaction: TransactionCreate):
    existing = await db.transactions.find_one({"id": transaction_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = transaction.model_dump()
    update_data['id'] = transaction_id
    update_data['created_at'] = existing['created_at']
    
    await db.transactions.replace_one({"id": transaction_id}, update_data)
    
    if isinstance(update_data['created_at'], str):
        update_data['created_at'] = datetime.fromisoformat(update_data['created_at'])
    
    return Transaction(**update_data)

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    result = await db.transactions.delete_one({"id": transaction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Transaction deleted"}

@api_router.get("/summary", response_model=MonthlySummary)
async def get_summary(month: Optional[str] = None, year: Optional[str] = None):
    query = {}
    
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(10000)
    
    total_income = sum(t['amount'] for t in transactions if t['type'] == 'income')
    total_expense = sum(t['amount'] for t in transactions if t['type'] == 'expense')
    
    return MonthlySummary(
        total_income=total_income,
        total_expense=total_expense,
        net_balance=total_income - total_expense,
        transaction_count=len(transactions)
    )

@api_router.get("/category-breakdown", response_model=List[CategoryBreakdown])
async def get_category_breakdown(month: Optional[str] = None, year: Optional[str] = None):
    query = {}
    
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(10000)
    
    # Group by category
    breakdown = {}
    for trans in transactions:
        cat = trans['category']
        trans_type = trans['type']
        key = f"{cat}_{trans_type}"
        
        if key not in breakdown:
            breakdown[key] = {
                'category': cat,
                'total': 0,
                'count': 0,
                'type': trans_type
            }
        
        breakdown[key]['total'] += trans['amount']
        breakdown[key]['count'] += 1
    
    return list(breakdown.values())

@api_router.get("/export-csv")
async def export_csv(month: Optional[str] = None, year: Optional[str] = None):
    query = {}
    
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    # Create CSV
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=['date', 'type', 'category', 'amount', 'description'])
    writer.writeheader()
    
    for trans in transactions:
        writer.writerow({
            'date': trans['date'],
            'type': trans['type'],
            'category': trans['category'],
            'amount': trans['amount'],
            'description': trans.get('description', '')
        })
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=transactions.csv"}
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()