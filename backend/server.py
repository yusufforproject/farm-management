from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import bcrypt
import jwt
from io import BytesIO
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ Models ============

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

class KontrakItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str  # "biaya" or "bonus"
    item_name: str
    harga_kontrak: float
    unit: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class KontrakItemCreate(BaseModel):
    category: str
    item_name: str
    harga_kontrak: float
    unit: str

class Periode(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nama_periode: str
    tanggal_mulai: str
    tanggal_selesai: str
    status: str = "aktif"  # aktif or selesai
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PeriodeCreate(BaseModel):
    nama_periode: str
    tanggal_mulai: str
    tanggal_selesai: str

class DataTruk(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    periode_id: str
    tonase: float
    ekor: int
    average: float = 0.0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DataTrukCreate(BaseModel):
    periode_id: str
    tonase: float
    ekor: int

class BiayaInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    periode_id: str
    kontrak_item_id: str
    item_name: str
    jumlah: float
    harga_kontrak: float
    unit: str
    sub_total: float = 0.0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BiayaInputCreate(BaseModel):
    periode_id: str
    kontrak_item_id: str
    jumlah: float

class BonusInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    periode_id: str
    item_name: str
    nilai: float
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BonusInputCreate(BaseModel):
    periode_id: str
    item_name: str
    nilai: float

# ============ Auth Functions ============

def create_token(user_id: str, username: str) -> str:
    payload = {"user_id": user_id, "username": username}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(authorization: str = Depends(lambda: None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    return verify_token(token)

# ============ Routes ============

@api_router.get("/")
async def root():
    return {"message": "Poultry Management API"}

@api_router.post("/auth/register")
async def register(user_data: UserLogin):
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    hashed = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    user = {
        "id": str(uuid.uuid4()),
        "username": user_data.username,
        "password_hash": hashed.decode('utf-8'),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    return {"message": "User registered successfully"}

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(user_data.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['username'])
    return LoginResponse(
        token=token,
        user=UserResponse(id=user['id'], username=user['username'])
    )

# ============ Kontrak Items ============

@api_router.post("/kontrak", response_model=KontrakItem)
async def create_kontrak_item(item: KontrakItemCreate):
    item_obj = KontrakItem(**item.model_dump())
    await db.kontrak_items.insert_one(item_obj.model_dump())
    return item_obj

@api_router.get("/kontrak", response_model=List[KontrakItem])
async def get_kontrak_items():
    items = await db.kontrak_items.find({}, {"_id": 0}).to_list(1000)
    return items

@api_router.get("/kontrak/{category}", response_model=List[KontrakItem])
async def get_kontrak_by_category(category: str):
    items = await db.kontrak_items.find({"category": category}, {"_id": 0}).to_list(1000)
    return items

@api_router.put("/kontrak/{item_id}", response_model=KontrakItem)
async def update_kontrak_item(item_id: str, item: KontrakItemCreate):
    result = await db.kontrak_items.update_one(
        {"id": item_id},
        {"$set": item.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    updated = await db.kontrak_items.find_one({"id": item_id}, {"_id": 0})
    return KontrakItem(**updated)

@api_router.delete("/kontrak/{item_id}")
async def delete_kontrak_item(item_id: str):
    result = await db.kontrak_items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted"}

# ============ Periode ============

@api_router.post("/periode", response_model=Periode)
async def create_periode(periode: PeriodeCreate):
    # Set other active periods to 'selesai'
    await db.periode.update_many({"status": "aktif"}, {"$set": {"status": "selesai"}})
    
    periode_obj = Periode(**periode.model_dump())
    await db.periode.insert_one(periode_obj.model_dump())
    return periode_obj

@api_router.get("/periode", response_model=List[Periode])
async def get_all_periode():
    periode_list = await db.periode.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return periode_list

@api_router.get("/periode/aktif", response_model=Periode)
async def get_active_periode():
    periode = await db.periode.find_one({"status": "aktif"}, {"_id": 0})
    if not periode:
        raise HTTPException(status_code=404, detail="No active periode")
    return Periode(**periode)

@api_router.put("/periode/{periode_id}/selesai")
async def close_periode(periode_id: str):
    result = await db.periode.update_one(
        {"id": periode_id},
        {"$set": {"status": "selesai"}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Periode not found")
    return {"message": "Periode closed"}

# ============ Data Truk ============

@api_router.post("/data-truk", response_model=DataTruk)
async def create_data_truk(data: DataTrukCreate):
    # Calculate average
    average = data.tonase / data.ekor if data.ekor > 0 else 0
    
    data_obj = DataTruk(**data.model_dump(), average=average)
    await db.data_truk.insert_one(data_obj.model_dump())
    return data_obj

@api_router.get("/data-truk/{periode_id}", response_model=List[DataTruk])
async def get_data_truk_by_periode(periode_id: str):
    data_list = await db.data_truk.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    return data_list

@api_router.delete("/data-truk/{data_id}")
async def delete_data_truk(data_id: str):
    result = await db.data_truk.delete_one({"id": data_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Data not found")
    return {"message": "Data deleted"}

# ============ Biaya ============

@api_router.post("/biaya", response_model=BiayaInput)
async def create_biaya(biaya: BiayaInputCreate):
    # Get kontrak item
    kontrak = await db.kontrak_items.find_one({"id": biaya.kontrak_item_id}, {"_id": 0})
    if not kontrak:
        raise HTTPException(status_code=404, detail="Kontrak item not found")
    
    sub_total = biaya.jumlah * kontrak['harga_kontrak']
    
    biaya_obj = BiayaInput(
        **biaya.model_dump(),
        item_name=kontrak['item_name'],
        harga_kontrak=kontrak['harga_kontrak'],
        unit=kontrak['unit'],
        sub_total=sub_total
    )
    await db.biaya_input.insert_one(biaya_obj.model_dump())
    return biaya_obj

@api_router.get("/biaya/{periode_id}", response_model=List[BiayaInput])
async def get_biaya_by_periode(periode_id: str):
    biaya_list = await db.biaya_input.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    return biaya_list

@api_router.delete("/biaya/{biaya_id}")
async def delete_biaya(biaya_id: str):
    result = await db.biaya_input.delete_one({"id": biaya_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Biaya not found")
    return {"message": "Biaya deleted"}

# ============ Bonus ============

@api_router.post("/bonus", response_model=BonusInput)
async def create_bonus(bonus: BonusInputCreate):
    bonus_obj = BonusInput(**bonus.model_dump())
    await db.bonus_input.insert_one(bonus_obj.model_dump())
    return bonus_obj

@api_router.get("/bonus/{periode_id}", response_model=List[BonusInput])
async def get_bonus_by_periode(periode_id: str):
    bonus_list = await db.bonus_input.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    return bonus_list

@api_router.delete("/bonus/{bonus_id}")
async def delete_bonus(bonus_id: str):
    result = await db.bonus_input.delete_one({"id": bonus_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bonus not found")
    return {"message": "Bonus deleted"}

# ============ RHUP Report ============

def get_average_range(average: float) -> str:
    """Determine which range category the average falls into"""
    if average < 1.0:
        return "< 1.0"
    elif 1.0 <= average < 1.1:
        return "1.0 - 1.09"
    elif 1.1 <= average < 1.2:
        return "1.1 - 1.19"
    elif 1.2 <= average < 1.3:
        return "1.2 - 1.29"
    elif 1.3 <= average < 1.4:
        return "1.3 - 1.39"
    elif 1.4 <= average < 1.5:
        return "1.4 - 1.49"
    elif 1.5 <= average < 1.6:
        return "1.5 - 1.59"
    elif 1.6 <= average < 1.7:
        return "1.6 - 1.69"
    elif 1.7 <= average < 1.8:
        return "1.7 - 1.79"
    elif 1.8 <= average < 1.9:
        return "1.8 - 1.89"
    elif 1.9 <= average < 2.0:
        return "1.9 - 1.99"
    elif 2.0 <= average < 2.1:
        return "2.0 - 2.09"
    elif 2.1 <= average < 2.2:
        return "2.1 - 2.19"
    elif 2.2 <= average < 2.3:
        return "2.2 - 2.29"
    else:
        return "2.3+"

@api_router.get("/rhup/{periode_id}")
async def get_rhup_report(periode_id: str):
    # Get periode info
    periode = await db.periode.find_one({"id": periode_id}, {"_id": 0})
    if not periode:
        raise HTTPException(status_code=404, detail="Periode not found")
    
    # Get all data
    biaya_list = await db.biaya_input.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    data_truk_list = await db.data_truk.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    bonus_list = await db.bonus_input.find({"periode_id": periode_id}, {"_id": 0}).to_list(1000)
    
    # Calculate Biaya totals
    total_biaya = sum(b['sub_total'] for b in biaya_list)
    total_tonase_biaya = sum(b['jumlah'] for b in biaya_list if b.get('unit') in ['Kg', 'kg', 'KG'])
    
    # Calculate Pendapatan by average ranges
    pendapatan_ranges = {}
    average_ranges_order = [
        "1.0 - 1.09", "1.1 - 1.19", "1.2 - 1.29", "1.3 - 1.39", "1.4 - 1.49",
        "1.5 - 1.59", "1.6 - 1.69", "1.7 - 1.79", "1.8 - 1.89", "1.9 - 1.99",
        "2.0 - 2.09", "2.1 - 2.19", "2.2 - 2.29", "2.3+"
    ]
    
    # Get harga kontrak for each range from kontrak_items
    kontrak_pendapatan = await db.kontrak_items.find({"category": "pendapatan"}, {"_id": 0}).to_list(1000)
    harga_per_range = {item['item_name']: item['harga_kontrak'] for item in kontrak_pendapatan}
    
    for range_name in average_ranges_order:
        pendapatan_ranges[range_name] = {
            "range": range_name,
            "tonase": 0.0,
            "harga_kontrak": harga_per_range.get(range_name, 20000),
            "sub_total": 0.0
        }
    
    # Aggregate tonase by range
    for data in data_truk_list:
        range_key = get_average_range(data['average'])
        if range_key in pendapatan_ranges:
            pendapatan_ranges[range_key]['tonase'] += data['tonase']
    
    # Calculate sub_total for each range
    total_pendapatan = 0
    total_tonase_pendapatan = 0
    for range_key in pendapatan_ranges:
        tonase = pendapatan_ranges[range_key]['tonase']
        harga = pendapatan_ranges[range_key]['harga_kontrak']
        pendapatan_ranges[range_key]['sub_total'] = tonase * harga
        total_pendapatan += pendapatan_ranges[range_key]['sub_total']
        total_tonase_pendapatan += tonase
    
    # Calculate Bonus total
    total_bonus = sum(b['nilai'] for b in bonus_list)
    
    return {
        "periode": periode,
        "biaya": {
            "items": biaya_list,
            "total_tonase": total_tonase_biaya,
            "total": total_biaya
        },
        "pendapatan": {
            "ranges": [pendapatan_ranges[r] for r in average_ranges_order],
            "total_tonase": total_tonase_pendapatan,
            "total": total_pendapatan
        },
        "bonus": {
            "items": bonus_list,
            "total": total_bonus
        },
        "data_truk": data_truk_list
    }

# ============ Export PDF ============

@api_router.get("/export-pdf/{periode_id}")
async def export_pdf(periode_id: str):
    # Get RHUP data
    rhup_data = await get_rhup_report(periode_id)
    
    # Create PDF in memory
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=10*mm, bottomMargin=10*mm)
    
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=16,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=12,
        alignment=TA_CENTER
    )
    
    title = Paragraph(f"RHUP - {rhup_data['periode']['nama_periode']}", title_style)
    elements.append(title)
    elements.append(Spacer(1, 10*mm))
    
    # Biaya Section
    biaya_data = [["No", "Jenis", "Jumlah", "Harga Kontrak", "Sub", "Total"]]
    for idx, item in enumerate(rhup_data['biaya']['items'], 1):
        biaya_data.append([
            str(idx),
            item['item_name'],
            f"{item['jumlah']:,.0f} {item['unit']}",
            f"Rp {item['harga_kontrak']:,.0f}",
            f"Rp {item['sub_total']:,.0f}",
            ""
        ])
    
    biaya_data.append(["Total", "", f"{rhup_data['biaya']['total_tonase']:,.0f} Kg", "", "", f"Rp {rhup_data['biaya']['total']:,.0f}"])
    
    biaya_table = Table(biaya_data, colWidths=[20*mm, 60*mm, 30*mm, 35*mm, 40*mm, 45*mm])
    biaya_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5568')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    
    elements.append(Paragraph("1. BIAYA", styles['Heading2']))
    elements.append(Spacer(1, 3*mm))
    elements.append(biaya_table)
    elements.append(Spacer(1, 10*mm))
    
    # Pendapatan Section
    pendapatan_data = [["No", "Range Average", "Tonase", "Harga Kontrak", "Sub Total"]]
    for idx, item in enumerate(rhup_data['pendapatan']['ranges'], 1):
        if item['tonase'] > 0:
            pendapatan_data.append([
                str(idx),
                item['range'],
                f"{item['tonase']:,.2f} Kg",
                f"Rp {item['harga_kontrak']:,.0f}",
                f"Rp {item['sub_total']:,.0f}"
            ])
    
    pendapatan_data.append(["Total", "", f"{rhup_data['pendapatan']['total_tonase']:,.2f} Kg", "", f"Rp {rhup_data['pendapatan']['total']:,.0f}"])
    
    pendapatan_table = Table(pendapatan_data, colWidths=[20*mm, 50*mm, 35*mm, 40*mm, 45*mm])
    pendapatan_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5568')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    
    elements.append(Paragraph("2. PENDAPATAN", styles['Heading2']))
    elements.append(Spacer(1, 3*mm))
    elements.append(pendapatan_table)
    elements.append(Spacer(1, 10*mm))
    
    # Bonus Section
    if rhup_data['bonus']['items']:
        bonus_data = [["No", "Item", "Nilai"]]
        for idx, item in enumerate(rhup_data['bonus']['items'], 1):
            bonus_data.append([str(idx), item['item_name'], f"Rp {item['nilai']:,.0f}"])
        
        bonus_data.append(["Total", "", f"Rp {rhup_data['bonus']['total']:,.0f}"])
        
        bonus_table = Table(bonus_data, colWidths=[20*mm, 80*mm, 50*mm])
        bonus_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5568')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        
        elements.append(Paragraph("3. BONUS", styles['Heading2']))
        elements.append(Spacer(1, 3*mm))
        elements.append(bonus_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=RHUP_{rhup_data['periode']['nama_periode']}.pdf"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()