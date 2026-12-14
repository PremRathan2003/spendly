import datetime as dt
import random
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Account, Budget, Transaction

router = APIRouter(prefix="/me", tags=["me"])


@router.get("")
def me(user: CurrentUser = Depends(current_user)):
    """Handy to test that your login token works."""
    return {"id": str(user.id), "email": user.email}


@router.delete("/data", status_code=204)
def delete_my_data(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """GDPR: permanently delete all of this user's accounts, transactions and budgets."""
    db.execute(delete(Transaction).where(Transaction.user_id == user.id))
    db.execute(delete(Budget).where(Budget.user_id == user.id))
    db.execute(delete(Account).where(Account.user_id == user.id))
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
    accounts = {k: Account(user_id=user.id, name=n, type=t, color=c) for k, (n, t, c, _) in targets.items()}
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
    db.add_all([
        Budget(user_id=user.id, category=c, monthly_limit=Decimal(v))
        for c, v in [("groceries", 300), ("eatingOut", 120), ("transport", 100), ("subscriptions", 40), ("shopping", 150)]
    ])
    db.commit()
    return {"accounts": len(accounts), "transactions": len(txns), "budgets": 5}
