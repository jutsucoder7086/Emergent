from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta
from fastapi.responses import StreamingResponse
import io
import csv
import jwt
from passlib.context import CryptContext
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-this-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(datetime.now(timezone.utc).timestamp()))
    email: EmailStr
    name: str
    hashed_password: str
    gender: Optional[Literal["male", "female", "other"]] = "male"
    profile_picture: Optional[str] = None  # Base64 encoded image or URL
    dob: Optional[str] = None
    occupation: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    gender: Optional[Literal["male", "female", "other"]] = "male"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    dob: Optional[str] = None
    occupation: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    profile_picture: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(datetime.now(timezone.utc).timestamp()))
    user_id: str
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

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# Auth Routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        hashed_password=hashed_password
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={"id": user.id, "email": user.email, "name": user.name}
    )

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    # Find user
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(user_data.password, user['hashed_password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user['id']})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={"id": user['id'], "email": user['email'], "name": user['name']}
    )

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user['id'],
        "email": current_user['email'],
        "name": current_user['name'],
        "gender": current_user.get('gender', 'male'),
        "profile_picture": current_user.get('profile_picture'),
        "dob": current_user.get('dob'),
        "occupation": current_user.get('occupation'),
        "phone": current_user.get('phone'),
        "address": current_user.get('address')
    }

@api_router.put("/auth/profile")
async def update_profile(profile_data: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    # Prepare update data (only include fields that are provided)
    update_fields = {k: v for k, v in profile_data.model_dump().items() if v is not None}
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Update user in database
    await db.users.update_one(
        {"id": current_user['id']},
        {"$set": update_fields}
    )
    
    # Get updated user
    updated_user = await db.users.find_one({"id": current_user['id']}, {"_id": 0})
    
    return {
        "id": updated_user['id'],
        "email": updated_user['email'],
        "name": updated_user['name'],
        "gender": updated_user.get('gender', 'male'),
        "profile_picture": updated_user.get('profile_picture'),
        "dob": updated_user.get('dob'),
        "occupation": updated_user.get('occupation'),
        "phone": updated_user.get('phone'),
        "address": updated_user.get('address')
    }

# Transaction Routes (Protected)
@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction: TransactionCreate, current_user: dict = Depends(get_current_user)):
    trans_obj = Transaction(user_id=current_user['id'], **transaction.model_dump())
    doc = trans_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.transactions.insert_one(doc)
    return trans_obj

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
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
async def update_transaction(
    transaction_id: str,
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):
    existing = await db.transactions.find_one({"id": transaction_id, "user_id": current_user['id']}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = transaction.model_dump()
    update_data['id'] = transaction_id
    update_data['user_id'] = current_user['id']
    update_data['created_at'] = existing['created_at']
    
    await db.transactions.replace_one({"id": transaction_id, "user_id": current_user['id']}, update_data)
    
    if isinstance(update_data['created_at'], str):
        update_data['created_at'] = datetime.fromisoformat(update_data['created_at'])
    
    return Transaction(**update_data)

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.transactions.delete_one({"id": transaction_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Transaction deleted"}

@api_router.get("/summary", response_model=MonthlySummary)
async def get_summary(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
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
async def get_category_breakdown(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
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
async def export_csv(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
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
        # Add +/- prefix to amount based on type
        amount_str = f"+{trans['amount']}" if trans['type'] == 'income' else f"-{trans['amount']}"
        
        writer.writerow({
            'date': trans['date'],
            'type': trans['type'],
            'category': trans['category'],
            'amount': amount_str,
            'description': trans.get('description', '')
        })
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=transactions.csv"}
    )

@api_router.get("/export-excel")
async def export_excel(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    # Create Excel workbook
    wb = Workbook()
    ws = wb.active
    ws.title = "Transactions"
    
    # Header styling
    header_fill = PatternFill(start_color="10b981", end_color="10b981", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF")
    
    # Add headers
    headers = ['Date', 'Type', 'Category', 'Amount (₹)', 'Description']
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal='center', vertical='center')
    
    # Color definitions
    income_font = Font(color="10b981", bold=True)
    expense_font = Font(color="f43f5e", bold=True)
    
    # Add data
    for row_idx, trans in enumerate(transactions, 2):
        ws.cell(row=row_idx, column=1, value=trans['date'])
        ws.cell(row=row_idx, column=2, value=trans['type'].capitalize())
        ws.cell(row=row_idx, column=3, value=trans['category'])
        
        # Amount cell with color based on type
        amount_cell = ws.cell(row=row_idx, column=4, value=trans['amount'])
        if trans['type'] == 'income':
            amount_cell.font = income_font
        else:
            amount_cell.font = expense_font
        
        ws.cell(row=row_idx, column=5, value=trans.get('description', ''))
    
    # Adjust column widths
    ws.column_dimensions['A'].width = 12
    ws.column_dimensions['B'].width = 10
    ws.column_dimensions['C'].width = 15
    ws.column_dimensions['D'].width = 12
    ws.column_dimensions['E'].width = 30
    
    # Save to bytes
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=transactions.xlsx"}
    )

@api_router.get("/export-pdf")
async def export_pdf(
    month: Optional[str] = None,
    year: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
    if month and year:
        query['date'] = {'$regex': f'^{year}-{month.zfill(2)}'}
    elif year:
        query['date'] = {'$regex': f'^{year}'}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    # Calculate summary
    total_income = sum(t['amount'] for t in transactions if t['type'] == 'income')
    total_expense = sum(t['amount'] for t in transactions if t['type'] == 'expense')
    net_balance = total_income - total_expense
    
    # Create PDF
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=A4)
    elements = []
    
    # Styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#10b981'),
        spaceAfter=30,
        alignment=1  # Center
    )
    
    # Title
    elements.append(Paragraph(f"Finance Tracker - {current_user['name']}", title_style))
    elements.append(Spacer(1, 20))
    
    # Summary section with colored amounts
    summary_data = [
        ['Summary', '', ''],
        ['Total Income', Paragraph(f'<font color="#10b981">₹{total_income:,.2f}</font>', styles['Normal']), ''],
        ['Total Expense', Paragraph(f'<font color="#f43f5e">₹{total_expense:,.2f}</font>', styles['Normal']), ''],
        ['Net Balance', Paragraph(f'<font color="{"#10b981" if net_balance >= 0 else "#f43f5e"}">₹{net_balance:,.2f}</font>', styles['Normal']), ''],
    ]
    
    summary_table = Table(summary_data, colWidths=[2*inch, 2*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10b981')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 14),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    
    elements.append(summary_table)
    elements.append(Spacer(1, 30))
    
    # Transactions table with colored amounts
    table_data = [['Date', 'Type', 'Category', 'Amount (₹)', 'Description']]
    
    for trans in transactions:
        # Color the amount based on transaction type
        amount_color = '#10b981' if trans['type'] == 'income' else '#f43f5e'
        amount_text = Paragraph(f'<font color="{amount_color}"><b>₹{trans["amount"]:,.2f}</b></font>', styles['Normal'])
        
        table_data.append([
            trans['date'],
            trans['type'].capitalize(),
            trans['category'],
            amount_text,
            trans.get('description', '')[:30]  # Truncate long descriptions
        ])
    
    # Create table
    trans_table = Table(table_data, colWidths=[1*inch, 0.8*inch, 1.2*inch, 1.2*inch, 2.3*inch])
    trans_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10b981')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    
    elements.append(trans_table)
    
    # Build PDF
    doc.build(elements)
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=transactions.pdf"}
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