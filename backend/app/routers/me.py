import datetime as dt
import random

import httpx
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..config import settings
from ..db import get_db
from ..models import Account, AccountMember, BankConnection, Budget, Category, MerchantRule, Plan, Transaction
from ..services import enablebanking as eb
from ..services.crypto import decrypt

router = APIRouter(prefix="/me", tags=["me"])


@router.get("")
def me(user: CurrentUser = Depends(current_user)):
    """Handy to test that your login token works."""
    return {"id": str(user.id), "email": user.email}


@router.get("/export")
def export_my_data(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """GDPR (right of access / portability): everything Spendly stores about you, as JSON. Bank secrets are excluded."""
    accounts = db.scalars(select(Account).where(Account.user_id == user.id).order_by(Account.created_at)).all()
    txns = db.scalars(select(Transaction).where(Transaction.user_id == user.id).order_by(Transaction.date.desc())).all()
    budgets = db.scalars(select(Budget).where(Budget.user_id == user.id)).all()
    plans = db.scalars(select(Plan).where(Plan.user_id == user.id)).all()
    cats = db.scalars(select(Category).where(Category.user_id == user.id)).all()
    banks = db.scalars(select(BankConnection).where(BankConnection.user_id == user.id)).all()
    data = {
        "exported_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "user": {"id": str(user.id), "email": user.email},
        "accounts": [{"id": str(a.id), "name": a.name, "type": a.type, "source": a.source,
                      "opening_balance": float(a.opening_balance), "created_at": a.created_at.isoformat()} for a in accounts],
        "transactions": [{"id": str(t.id), "account_id": str(t.account_id), "date": t.date.isoformat(),
                          "description": t.description, "amount": float(t.amount), "category": t.category,
                          "source": t.source, "labels": [x for x in t.labels.split(",") if x]} for t in txns],
        "categories": [{"key": c.key, "label": c.label, "icon": c.icon, "color": c.color, "kind": c.kind} for c in cats],
        "budgets": [{"category": b.category, "monthly_limit": float(b.monthly_limit)} for b in budgets],
        "plans": [{"name": p.name, "amount": float(p.amount), "start_date": p.start_date.isoformat(),
                   "end_date": p.end_date.isoformat(), "categories": [c for c in p.categories.split(",") if c]} for p in plans],
        "bank_connections": [{"bank": c.provider_name, "connected_at": c.created_at.isoformat(),
                              "access_valid_until": c.expires_at.isoformat(),
                              "last_synced_at": c.last_synced_at.isoformat() if c.last_synced_at else None} for c in banks],
    }
    filename = f"spendly-export-{dt.date.today().isoformat()}.json"
    return JSONResponse(data, headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.delete("", status_code=204)
def delete_my_account(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Delete everything AND the login itself (required by the App Store for apps with sign-up)."""
    if not settings.supabase_secret_key:
        raise HTTPException(503, "Account deletion isn't set up on the server yet. Please email us and we'll delete it.")
    delete_my_data(user, db)
    key = settings.supabase_secret_key
    r = httpx.delete(f"{settings.supabase_url.rstrip('/')}/auth/v1/admin/users/{user.id}",
                     headers={"apikey": key, "Authorization": f"Bearer {key}"}, timeout=20)
    if r.status_code not in (200, 204, 404):
        raise HTTPException(502, "Your data was deleted, but we couldn't remove your login. Please email us.")


@router.delete("/data", status_code=204)
def delete_my_data(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """GDPR (right to erasure): permanently delete all of this user's data, and withdraw any bank consents."""
    for c in db.scalars(select(BankConnection).where(BankConnection.user_id == user.id)).all():
        try:
            eb.delete_session(decrypt(c.access_token_enc))
        except Exception:
            pass  # consent may already have expired; we still delete our copy
    db.execute(delete(Transaction).where(Transaction.user_id == user.id))
    db.execute(delete(AccountMember).where(AccountMember.user_id == user.id))
    if user.email:
        db.execute(delete(AccountMember).where(AccountMember.email == user.email.strip().lower()))
    db.execute(delete(Budget).where(Budget.user_id == user.id))
    db.execute(delete(Plan).where(Plan.user_id == user.id))
    db.execute(delete(Category).where(Category.user_id == user.id))
    db.execute(delete(MerchantRule).where(MerchantRule.user_id == user.id))
    db.execute(delete(Account).where(Account.user_id == user.id))
    db.execute(delete(BankConnection).where(BankConnection.user_id == user.id))
    db.commit()


@router.delete("/demo-data", status_code=204)
def remove_demo_data(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Remove the sample accounts (and their transactions) created by 'Try sample data'. Real data is untouched."""
    db.execute(delete(Account).where(Account.user_id == user.id, Account.is_demo.is_(True)))
    db.commit()


@router.post("/demo-data", status_code=201)
def add_demo_data(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Fill an empty account with ~7 months of realistic demo data (for testing and screenshots)."""
    if db.scalar(select(Account.id).where(Account.user_id == user.id).limit(1)):
        raise HTTPException(409, "You already have data. Delete it first with DELETE /me/data.")

    targets = {  # balance each account should end up with
        "aib": ("AIB Current", "Current account", "#7C3AED", Decimal("1840.25")),
        "revolut": ("Revolut", "Personal", "#3B82F6", Decimal("312.60")),
        "boi": ("Bank of Ireland", "Savings", "#0EA5E9", Decimal("4200.00")),
    }
    accounts = {k: Account(user_id=user.id, name=n, type=t, color=c, is_demo=True) for k, (n, t, c, _) in targets.items()}
    db.add_all(accounts.values())
    db.flush()  # gives the accounts their ids

    r = random.Random(42)
    txns: list[Transaction] = []

    def add(day: dt.date, desc: str, amount: float, cat: str, acc: str = "aib"):
        txns.append(Transaction(user_id=user.id, account_id=accounts[acc].id, date=day, description=desc,
                                amount=Decimal(str(round(amount, 2))), category=cat))

    today = dt.date.today()
    for back in range(200):
        d = today - dt.timedelta(days=back)
        dom, dow = d.day, d.weekday()  # Monday = 0
        if dom in (10, 25):
            add(d, "Salary", 1225, "income")
        if dom == 1:
            add(d, "Rent", -950, "rent")
        if dom == 3:
            add(d, "Netflix", -15.99, "subscriptions", "revolut")
        if dom == 7:
            add(d, "Spotify", -10.99, "subscriptions", "revolut")
        if dom == 12:
            add(d, "Electric Ireland", -(70 + r.random() * 30), "bills")
        if dom == 18:
            add(d, "Three Mobile", -20, "bills")
        if dow == 5:
            add(d, r.choice(["Tesco", "Lidl"]), -(35 + r.random() * 45), "groceries")
        if dow == 2 and r.random() > 0.3:
            add(d, "Aldi", -(15 + r.random() * 20), "groceries")
        if dow == 0:
            add(d, "Leap Card top-up", -20, "transport")
        if r.random() > 0.82:
            add(d, r.choice(["Deliveroo", "Just Eat", "Starbucks", "Supermac's"]), -(6 + r.random() * 22), "eatingOut", "revolut")
        if r.random() > 0.93:
            add(d, r.choice(["Penneys", "Amazon", "Smyths", "Boots"]), -(12 + r.random() * 60), "shopping", "revolut")

    # opening balance = target − everything that happened since, so today's balances look right
    for key, acc in accounts.items():
        spent = sum((t.amount for t in txns if t.account_id == acc.id), Decimal("0"))
        acc.opening_balance = targets[key][3] - spent

    db.add_all(txns)
    # Keep any budgets the user already set; only add the missing demo ones.
    have = set(db.scalars(select(Budget.category).where(Budget.user_id == user.id)).all())
    new_budgets = [
        Budget(user_id=user.id, category=c, monthly_limit=Decimal(v))
        for c, v in [("groceries", 300), ("eatingOut", 120), ("transport", 100), ("subscriptions", 40), ("shopping", 150)]
        if c not in have
    ]
    db.add_all(new_budgets)
    db.commit()
    return {"accounts": len(accounts), "transactions": len(txns), "budgets": len(new_budgets)}
