import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..access import accessible_ids_query, get_account
from ..models import Account, AccountMember, MerchantRule, Transaction
from ..services.categorise import normalise
from ..schemas import TxnIn, TxnOut, TxnUpdate
from ..utils import month_range
from .categories import ensure_category

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _own_txn(db: Session, user: CurrentUser, txn_id: uuid.UUID) -> Transaction:
    """A transaction in any account this user can use (own accounts or shared wallets)."""
    t = db.get(Transaction, txn_id)
    if not t or not db.scalar(select(Account.id).where(Account.id == t.account_id, Account.id.in_(accessible_ids_query(user)))):
        raise HTTPException(404, "Transaction not found")
    return t


def _authors(db: Session, user: CurrentUser, txns) -> dict:
    """user_id -> short name (email before @) for transactions other people added to shared wallets."""
    others = {t.user_id for t in txns if t.user_id != user.id}
    if not others:
        return {}
    rows = db.execute(select(AccountMember.user_id, AccountMember.email).where(AccountMember.user_id.in_(others))).all()
    return {uid: email.split("@")[0] for uid, email in rows}


def _out(t: Transaction, user: CurrentUser, authors: dict, applied: int = 0) -> TxnOut:
    out = TxnOut.model_validate(t)
    out.applied_to = applied
    if t.user_id != user.id:
        out.author = authors.get(t.user_id, "someone")
    return out


@router.get("", response_model=list[TxnOut])
def list_transactions(
    q: str | None = Query(None, max_length=60, description="Search in description"),
    kind: Literal["all", "expense", "income"] = Query("all", alias="type"),
    month: str | None = Query(None, pattern=r"^\d{4}-\d{2}$", examples=["2026-12"]),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user: CurrentUser = Depends(current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Transaction).where(Transaction.account_id.in_(accessible_ids_query(user)))
    if q:
        stmt = stmt.where(Transaction.description.ilike(f"%{q}%"))
    if kind == "expense":
        stmt = stmt.where(Transaction.amount < 0)
    elif kind == "income":
        stmt = stmt.where(Transaction.amount > 0)
    if month:
        start, end = month_range(month)
        stmt = stmt.where(Transaction.date >= start, Transaction.date < end)
    stmt = stmt.order_by(Transaction.date.desc(), Transaction.created_at.desc()).limit(limit).offset(offset)
    txns = db.scalars(stmt).all()
    authors = _authors(db, user, txns)
    return [_out(t, user, authors) for t in txns]


@router.post("", response_model=TxnOut, status_code=201)
def create_transaction(body: TxnIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    if get_account(db, user, body.account_id).source == "bank":
        raise HTTPException(400, "This account is synced from your bank. Add manual transactions to a manual account.")
    ensure_category(db, user.id, body.category)
    data = body.model_dump()
    data["labels"] = ",".join(data.get("labels") or [])
    t = Transaction(user_id=user.id, **data)
    db.add(t)
    db.commit()
    db.refresh(t)
    return _out(t, user, {})


@router.patch("/{txn_id}", response_model=TxnOut)
def update_transaction(txn_id: uuid.UUID, body: TxnUpdate, user: CurrentUser = Depends(current_user),
                       db: Session = Depends(get_db)):
    t = _own_txn(db, user, txn_id)
    changes = body.model_dump(exclude_unset=True)
    if "account_id" in changes:
        get_account(db, user, changes["account_id"])
    if changes.get("amount") == 0:
        raise HTTPException(422, "amount can't be 0")
    if changes.get("category"):
        ensure_category(db, user.id, changes["category"])
    if "labels" in changes:
        changes["labels"] = ",".join(changes["labels"] or [])
    for k, v in changes.items():
        setattr(t, k, v)

    applied = 0
    if "category" in changes and t.source == "bank":
        # remember this merchant → category, and fix its other bank transactions too
        key = normalise(t.description)
        rule = db.scalar(select(MerchantRule).where(MerchantRule.user_id == user.id, MerchantRule.merchant == key))
        if rule:
            rule.category = changes["category"]
        else:
            db.add(MerchantRule(user_id=user.id, merchant=key, category=changes["category"]))
        same = [x for x in db.scalars(select(Transaction).where(
            Transaction.user_id == user.id, Transaction.source == "bank", Transaction.id != t.id)).all()
            if normalise(x.description) == key and x.category != changes["category"]]
        for x in same:
            x.category = changes["category"]
        applied = len(same)

    db.commit()
    db.refresh(t)
    return _out(t, user, _authors(db, user, [t]), applied)


@router.delete("/{txn_id}", status_code=204)
def delete_transaction(txn_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    t = _own_txn(db, user, txn_id)
    if t.source == "bank":
        raise HTTPException(400, "Bank transactions can't be deleted; they'd come back on the next sync.")
    db.delete(t)
    db.commit()
