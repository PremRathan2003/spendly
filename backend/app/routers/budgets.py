from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Budget
from ..schemas import BudgetIn, BudgetOut, CategoryKey
from .categories import ensure_category

router = APIRouter(prefix="/budgets", tags=["budgets"])


@router.get("", response_model=list[BudgetOut])
def list_budgets(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Budget).where(Budget.user_id == user.id).order_by(Budget.category)).all()


@router.put("/{category}", response_model=BudgetOut)
def set_budget(category: CategoryKey, body: BudgetIn, user: CurrentUser = Depends(current_user),
               db: Session = Depends(get_db)):
    """Create or update the monthly limit for one category."""
    ensure_category(db, user.id, category)
    b = db.scalar(select(Budget).where(Budget.user_id == user.id, Budget.category == category))
    if b:
        b.monthly_limit = body.monthly_limit
    else:
        b = Budget(user_id=user.id, category=category, monthly_limit=body.monthly_limit)
        db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.delete("/{category}", status_code=204)
def delete_budget(category: CategoryKey, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    b = db.scalar(select(Budget).where(Budget.user_id == user.id, Budget.category == category))
    if not b:
        raise HTTPException(404, "Budget not found")
    db.delete(b)
    db.commit()
