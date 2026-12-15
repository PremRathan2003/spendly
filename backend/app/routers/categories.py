import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from ..access import accessible_ids_query
from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Budget, Category, MerchantRule, Plan, Transaction
from ..schemas import BUILTIN_CATEGORIES, CategoryIn, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["categories"])
MAX_CUSTOM = 50


def ensure_category(db: Session, user_id: uuid.UUID, key: str) -> None:
    """Built-in keys are always fine; a custom key must belong to this user."""
    if key in BUILTIN_CATEGORIES:
        return
    if not db.scalar(select(Category.id).where(Category.key == key, Category.user_id == user_id)):
        raise HTTPException(400, "Unknown category")


def _own(db: Session, user: CurrentUser, key: str) -> Category:
    c = db.scalar(select(Category).where(Category.key == key, Category.user_id == user.id))
    if not c:
        raise HTTPException(404, "Category not found")
    return c


@router.get("", response_model=list[CategoryOut])
def list_categories(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Your own categories, plus (read-only) custom categories used on transactions in shared wallets you're in."""
    mine = db.scalars(select(Category).where(Category.user_id == user.id).order_by(Category.created_at)).all()
    used = select(Transaction.category).where(
        Transaction.account_id.in_(accessible_ids_query(user)), Transaction.user_id != user.id).distinct()
    theirs = db.scalars(select(Category).where(Category.user_id != user.id, Category.key.in_(used))).all()
    return [CategoryOut.model_validate(c) for c in mine] + \
        [CategoryOut(key=c.key, label=c.label, icon=c.icon, color=c.color, kind=c.kind, mine=False) for c in theirs]


@router.post("", response_model=CategoryOut, status_code=201)
def create_category(body: CategoryIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    count = len(db.scalars(select(Category.id).where(Category.user_id == user.id)).all())
    if count >= MAX_CUSTOM:
        raise HTTPException(400, f"You can have up to {MAX_CUSTOM} of your own categories.")
    c = Category(user_id=user.id, key=f"c_{secrets.token_hex(4)}", **body.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.patch("/{key}", response_model=CategoryOut)
def update_category(key: str, body: CategoryUpdate, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    c = _own(db, user, key)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{key}", status_code=204)
def delete_category(key: str, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Its transactions move to 'Other'; its budget and learned rules go; plans stop counting it."""
    c = _own(db, user, key)
    db.execute(update(Transaction).where(Transaction.user_id == user.id, Transaction.category == key).values(category="other"))
    db.execute(delete(Budget).where(Budget.user_id == user.id, Budget.category == key))
    db.execute(delete(MerchantRule).where(MerchantRule.user_id == user.id, MerchantRule.category == key))
    for p in db.scalars(select(Plan).where(Plan.user_id == user.id)).all():
        cats = [x for x in p.categories.split(",") if x and x != key]
        p.categories = ",".join(cats)
    db.delete(c)
    db.commit()
