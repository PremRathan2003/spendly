import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..access import accessible_ids_query, get_account
from ..models import Account, AccountMember, Transaction
from ..schemas import AccountIn, AccountOut, AccountUpdate

router = APIRouter(prefix="/accounts", tags=["accounts"])


def _to_out(a: Account, txn_sum: Decimal, user: CurrentUser, members: int = 0) -> AccountOut:
    return AccountOut(id=a.id, name=a.name, type=a.type, color=a.color, source=a.source,
                      balance=float(a.opening_balance + txn_sum),
                      role="owner" if a.user_id == user.id else "member", members=members, is_demo=a.is_demo)


def _member_counts(db: Session, ids) -> dict:
    return dict(db.execute(
        select(AccountMember.account_id, func.count()).where(AccountMember.account_id.in_(ids), AccountMember.status == "active")
        .group_by(AccountMember.account_id)
    ).all())


def _balance(db: Session, account_id: uuid.UUID) -> Decimal:
    return Decimal(db.scalar(select(func.coalesce(func.sum(Transaction.amount), 0)).where(Transaction.account_id == account_id)))


@router.get("", response_model=list[AccountOut])
def list_accounts(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Your accounts plus shared wallets you've joined. Balances include everyone's transactions."""
    accounts = db.scalars(select(Account).where(Account.id.in_(accessible_ids_query(user))).order_by(Account.created_at)).all()
    ids = [a.id for a in accounts]
    sums = dict(
        db.execute(
            select(Transaction.account_id, func.coalesce(func.sum(Transaction.amount), 0))
            .where(Transaction.account_id.in_(ids))
            .group_by(Transaction.account_id)
        ).all()
    ) if ids else {}
    counts = _member_counts(db, ids) if ids else {}
    return [_to_out(a, sums.get(a.id, Decimal("0")), user, counts.get(a.id, 0)) for a in accounts]


@router.post("", response_model=AccountOut, status_code=201)
def create_account(body: AccountIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    a = Account(user_id=user.id, **body.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return _to_out(a, Decimal("0"), user)


@router.patch("/{account_id}", response_model=AccountOut)
def update_account(account_id: uuid.UUID, body: AccountUpdate, user: CurrentUser = Depends(current_user),
                   db: Session = Depends(get_db)):
    """Rename an account or change its type/colour (works for bank accounts too). Owner only."""
    a = get_account(db, user, account_id, owner=True)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(a, k, v)
    db.commit()
    db.refresh(a)
    return _to_out(a, _balance(db, a.id), user, _member_counts(db, [a.id]).get(a.id, 0))


@router.delete("/{account_id}", status_code=204)
def delete_account(account_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    a = get_account(db, user, account_id, owner=True)
    if a.source == "bank":
        raise HTTPException(400, "Bank accounts are removed by disconnecting the bank.")
    db.delete(a)  # its transactions are deleted too (ON DELETE CASCADE)
    db.commit()
