import base64
import binascii
import datetime as dt
import re
from collections import defaultdict
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..config import settings
from ..db import get_db
from ..models import Category, MerchantRule
from ..services.categorise import categorise, normalise
from ..services.receipts import ReceiptError, scan

router = APIRouter(prefix="/receipts", tags=["receipts"])

MAX_BYTES = 5 * 1024 * 1024  # the vision API's per-image limit
EXPENSE_BUILTINS = {"groceries": "Groceries", "eatingOut": "Eating out", "transport": "Transport", "rent": "Rent",
                    "bills": "Bills", "subscriptions": "Subscriptions", "shopping": "Shopping", "other": "Other"}

_usage: dict[tuple[str, dt.date], int] = defaultdict(int)  # (user, day) -> scans; resets on restart, which is fine


class ScanIn(BaseModel):
    image_base64: str = Field(max_length=7_200_000)  # ~5 MB once decoded
    media_type: Literal["image/jpeg", "image/png", "image/webp", "image/gif"] = "image/jpeg"


class ScanOut(BaseModel):
    merchant: str
    amount: float  # positive; it's an expense
    date: dt.date | None
    category: str
    currency: str


@router.post("/scan", response_model=ScanOut)
def scan_receipt(body: ScanIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Photo of a receipt in, suggested transaction out. The image isn't stored."""
    key = (str(user.id), dt.date.today())
    if _usage[key] >= settings.receipt_daily_limit:
        raise HTTPException(429, f"You've scanned {settings.receipt_daily_limit} receipts today. Try again tomorrow.")

    data = re.sub(r"^data:[^,]+,", "", body.image_base64.strip())  # accept data: URLs too
    try:
        size = len(base64.b64decode(data, validate=True))
    except (binascii.Error, ValueError):
        raise HTTPException(400, "That doesn't look like an image.")
    if size > MAX_BYTES:
        raise HTTPException(413, "That photo is too large (max 5 MB). Try a smaller one.")

    cats = dict(EXPENSE_BUILTINS)
    for c in db.scalars(select(Category).where(Category.user_id == user.id, Category.kind == "expense")).all():
        cats[c.key] = c.label

    try:
        res = scan(data, body.media_type, cats)
    except ReceiptError as e:
        raise HTTPException(503 if "set up" in str(e) else 422, str(e))
    _usage[key] += 1

    if not res.get("is_receipt"):
        raise HTTPException(422, "That doesn't look like a receipt. Try another photo.")
    try:
        amount = round(abs(float(res.get("total") or 0)), 2)
    except (TypeError, ValueError):
        amount = 0
    if amount <= 0:
        raise HTTPException(422, "Couldn't find the total on that receipt. Try a clearer photo.")

    merchant = (str(res.get("merchant") or "").strip() or "Receipt")[:140]
    try:
        date = dt.date.fromisoformat(str(res.get("date") or ""))
        if date > dt.date.today() or date < dt.date.today() - dt.timedelta(days=730):
            date = None
    except ValueError:
        date = None

    # Your own learned rule for this merchant wins; then the AI's pick; then our keyword rules.
    rules = {r.merchant: r.category for r in db.scalars(select(MerchantRule).where(MerchantRule.user_id == user.id))}
    category = rules.get(normalise(merchant)) or (res.get("category") if res.get("category") in cats else None) \
        or categorise(merchant, -amount, rules)
    if category in ("income", "transfers"):
        category = "other"

    return ScanOut(merchant=merchant, amount=amount, date=date, category=category,
                   currency=str(res.get("currency") or "EUR")[:3].upper())
