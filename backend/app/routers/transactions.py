import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Account, Transaction
from ..schemas import TxnIn, TxnOut, TxnUpdate
from ..utils import month_range

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _own_account(db: Session, user_id: uuid.UUID, account_id: uuid.UUID) -> Account:
    a = db.get(Account, account_id)
    if not a or a.user_id != user_id:
        raise HTTPException(404, "Account not found")
    return a


def _own_txn(db: Session, user_id: uuid.UUID, txn_id: uuid.UUID) -> Transaction:
    t = db.get(Transaction, txn_id)
    if not t or t.user_id != user_id:
        raise HTTPException(404, "Transaction not found")
    return t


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
    stmt = select(Transaction).where(Transaction.user_id == user.id)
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
    return db.scalars(stmt).all()


@router.post("", response_model=TxnOut, status_code=201)
def create_transaction(body: TxnIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    if _own_account(db, user.id, body.account_id).source == "bank":
        raise HTTPException(400, "This account is synced from your bank. Add manual transactions to a manual account.")
    t = Transaction(user_id=user.id, **body.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.patch("/{txn_id}", response_model=TxnOut)
def update_transaction(txn_id: uuid.UUID, body: TxnUpdate, user: CurrentUser = Depends(current_user),
                       db: Session = Depends(get_db)):
    t = _own_txn(db, user.id, txn_id)
    changes = body.model_dump(exclude_unset=True)
    if "account_id" in changes:
        _own_account(db, user.id, changes["account_id"])
    if changes.get("amount") == 0:
        raise HTTPException(422, "amount can't be 0")
    for k, v in changes.items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return t


@router.delete("/{txn_id}", status_code=204)
def delete_transaction(txn_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own_txn(db, user.id, txn_id))
    db.commit()
