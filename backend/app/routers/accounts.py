import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Account, Transaction
from ..schemas import AccountIn, AccountOut, AccountUpdate

router = APIRouter(prefix="/accounts", tags=["accounts"])


def _to_out(a: Account, txn_sum: Decimal) -> AccountOut:
    return AccountOut(id=a.id, name=a.name, type=a.type, color=a.color, source=a.source,
                      balance=float(a.opening_balance + txn_sum))


@router.get("", response_model=list[AccountOut])
def list_accounts(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    accounts = db.scalars(select(Account).where(Account.user_id == user.id).order_by(Account.created_at)).all()
    sums = dict(
        db.execute(
            select(Transaction.account_id, func.coalesce(func.sum(Transaction.amount), 0))
            .where(Transaction.user_id == user.id)
            .group_by(Transaction.account_id)
        ).all()
    )
    return [_to_out(a, sums.get(a.id, Decimal("0"))) for a in accounts]


@router.post("", response_model=AccountOut, status_code=201)
def create_account(body: AccountIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    a = Account(user_id=user.id, **body.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return _to_out(a, Decimal("0"))


@router.patch("/{account_id}", response_model=AccountOut)
def update_account(account_id: uuid.UUID, body: AccountUpdate, user: CurrentUser = Depends(current_user),
                   db: Session = Depends(get_db)):
    """Rename an account or change its type/colour (works for bank accounts too)."""
    a = db.get(Account, account_id)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Account not found")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(a, k, v)
    db.commit()
    db.refresh(a)
    txn_sum = db.scalar(select(func.coalesce(func.sum(Transaction.amount), 0)).where(Transaction.account_id == a.id))
    return _to_out(a, Decimal(txn_sum))


@router.delete("/{account_id}", status_code=204)
def delete_account(account_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    a = db.get(Account, account_id)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Account not found")
    if a.source == "bank":
        raise HTTPException(400, "Bank accounts are removed by disconnecting the bank.")
    db.delete(a)  # its transactions are deleted too (ON DELETE CASCADE)
    db.commit()
