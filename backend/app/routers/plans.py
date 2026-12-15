import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Plan
from ..schemas import PlanIn, PlanOut
from .categories import ensure_category

router = APIRouter(prefix="/plans", tags=["plans"])


def _out(p: Plan) -> PlanOut:
    return PlanOut(id=p.id, name=p.name, amount=float(p.amount), start_date=p.start_date, end_date=p.end_date,
                   categories=[c for c in p.categories.split(",") if c], color=p.color)


def _own(db: Session, user: CurrentUser, plan_id: uuid.UUID) -> Plan:
    p = db.get(Plan, plan_id)
    if not p or p.user_id != user.id:
        raise HTTPException(404, "Plan not found")
    return p


@router.get("", response_model=list[PlanOut])
def list_plans(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    plans = db.scalars(select(Plan).where(Plan.user_id == user.id).order_by(Plan.start_date.desc())).all()
    return [_out(p) for p in plans]


@router.post("", response_model=PlanOut, status_code=201)
def create_plan(body: PlanIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    for c in body.categories:
        ensure_category(db, user.id, c)
    data = body.model_dump()
    data["categories"] = ",".join(body.categories)
    p = Plan(user_id=user.id, **data)
    db.add(p)
    db.commit()
    db.refresh(p)
    return _out(p)


@router.put("/{plan_id}", response_model=PlanOut)
def update_plan(plan_id: uuid.UUID, body: PlanIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    p = _own(db, user, plan_id)
    for c in body.categories:
        ensure_category(db, user.id, c)
    for k, v in body.model_dump().items():
        setattr(p, k, ",".join(v) if k == "categories" else v)
    db.commit()
    db.refresh(p)
    return _out(p)


@router.delete("/{plan_id}", status_code=204)
def delete_plan(plan_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, user, plan_id))
    db.commit()
