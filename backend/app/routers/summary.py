from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from ..access import accessible_ids_query
from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Transaction
from ..schemas import CategoryTotal, MonthTotal, Summary
from ..utils import month_range, shift_month, this_month

router = APIRouter(tags=["summary"])


@router.get("/summary", response_model=Summary)
def summary(
    month: str | None = Query(None, pattern=r"^\d{4}-\d{2}$", description="Defaults to this month"),
    user: CurrentUser = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Everything the dashboard needs in one call: totals, spend by category, last 6 months."""
    key = month or this_month()
    start, end = month_range(key)
    in_month = (Transaction.account_id.in_(accessible_ids_query(user)), Transaction.date >= start, Transaction.date < end,
                Transaction.category != "transfers")

    income, expenses = db.execute(
        select(
            func.coalesce(func.sum(case((Transaction.amount > 0, Transaction.amount), else_=0)), 0),
            func.coalesce(func.sum(case((Transaction.amount < 0, -Transaction.amount), else_=0)), 0),
        ).where(*in_month)
    ).one()

    cats = db.execute(
        select(Transaction.category, func.sum(-Transaction.amount).label("total"))
        .where(*in_month, Transaction.amount < 0)
        .group_by(Transaction.category)
        .order_by(func.sum(-Transaction.amount).desc())
    ).all()

    first_key = shift_month(key, -5)
    six_start, _ = month_range(first_key)
    month_col = func.to_char(Transaction.date, "YYYY-MM")
    per_month = dict(
        db.execute(
            select(month_col, func.sum(-Transaction.amount))
            .where(Transaction.account_id.in_(accessible_ids_query(user)), Transaction.date >= six_start, Transaction.date < end,
                   Transaction.amount < 0, Transaction.category != "transfers")
            .group_by(month_col)
        ).all()
    )

    return Summary(
        month=key,
        income=float(income),
        expenses=float(expenses),
        net=float(income - expenses),
        by_category=[CategoryTotal(category=c, amount=float(t)) for c, t in cats],
        last_months=[
            MonthTotal(month=k, expenses=float(per_month.get(k, 0)))
            for k in (shift_month(key, i) for i in range(-5, 1))
        ],
    )
