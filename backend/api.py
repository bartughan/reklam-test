import datetime as dt
import os
from typing import List, Optional

import requests
from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import select

from mailer import generate_template, send_bulk
from models import Business, EmailLog, SessionLocal, Template
from scraper import search_and_store

load_dotenv()

app = FastAPI(title="pr_scraper API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    yield db
    db.close()


# şemalar (test zımbırtılarını kaldır mailtrap iyi iş yapıyo)
class SearchRequest(BaseModel):
    query: str
    cities: List[str]
    limit: int = 20
    scrape_email: bool = True


class DraftRequest(BaseModel):
    blurb: str
    subject: Optional[str] = None


class SendRequest(BaseModel):
    subject: str
    body: str
    business_ids: List[int]
    dry_run: bool = False


class TemplateIn(BaseModel):
    name: str
    subject: str
    body: str


class TemplateOut(TemplateIn):
    id: int
    created_at: dt.datetime
    updated_at: dt.datetime
    model_config = {"from_attributes": True}


class BusinessOut(BaseModel):
    id: int
    place_id: str
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    email: Optional[str] = None
    city: Optional[str] = None
    query: Optional[str] = None
    created_at: dt.datetime
    updated_at: dt.datetime
    model_config = {"from_attributes": True}


class EmailLogOut(BaseModel):
    id: int
    to_addr: str
    subject: str
    body: str
    dry_run: bool
    sent_at: dt.datetime
    model_config = {"from_attributes": True}


class BusinessDetail(BusinessOut):
    emails: List[EmailLogOut] = []


# işletme endpointleri -- fallbackları ekle çarşamba zort olma
@app.post("/search", response_model=List[BusinessOut])
def search(req: SearchRequest, db=Depends(get_db)):
    api_key = os.getenv("GOOGLE_MAPS_API_KEY")
    http = requests.Session()
    new_rows = []
    for city in req.cities:
        new_rows += search_and_store(db, req.query, city, api_key, http,
                                     limit=req.limit, scrape_email=req.scrape_email)
    return new_rows


@app.get("/businesses", response_model=List[BusinessOut])
def list_businesses(city: Optional[str] = None, query: Optional[str] = None,
                    has_email: bool = False, db=Depends(get_db)):
    q = select(Business)
    if city:
        q = q.where(Business.city == city)
    if query:
        q = q.where(Business.query == query)
    if has_email:
        q = q.where(Business.email.isnot(None), Business.email != "")
    return db.scalars(q).all()


@app.get("/businesses/{business_id}", response_model=BusinessDetail)
def get_business(business_id: int, db=Depends(get_db)):
    return db.get(Business, business_id)


@app.get("/templates", response_model=List[TemplateOut])
def list_templates(db=Depends(get_db)):
    return db.scalars(select(Template).order_by(Template.updated_at.desc())).all()


@app.post("/templates", response_model=TemplateOut)
def create_template(req: TemplateIn, db=Depends(get_db)):
    t = Template(**req.model_dump())
    db.add(t)
    db.commit()
    return t


@app.put("/templates/{template_id}", response_model=TemplateOut)
def update_template(template_id: int, req: TemplateIn, db=Depends(get_db)):
    t = db.get(Template, template_id)
    t.name, t.subject, t.body = req.name, req.subject, req.body
    db.commit()
    return t


@app.delete("/templates/{template_id}")
def delete_template(template_id: int, db=Depends(get_db)):
    t = db.get(Template, template_id)
    db.delete(t)
    db.commit()
    return {"ok": True}


# taslak-gönder endpointleri
@app.post("/draft")
def draft(req: DraftRequest):
    return generate_template(req.blurb, subject=req.subject)


@app.post("/send")
def send(req: SendRequest, db=Depends(get_db)):
    rows = db.scalars(select(Business).where(Business.id.in_(req.business_ids))).all()
    template = {"subject": req.subject, "body": req.body}
    sent = send_bulk(rows, template, dry_run=req.dry_run)
    for b, to_addr, rendered in sent:
        db.add(EmailLog(business_id=b.id, to_addr=to_addr, subject=rendered["subject"],
                        body=rendered["body"], dry_run=req.dry_run))
    db.commit()
    return {"selected": len(rows), "sent": len(sent)}
