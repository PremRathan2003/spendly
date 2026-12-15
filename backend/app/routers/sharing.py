"""Shared wallets: invite people by email, accept/decline invites, see and remove members."""
import re
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..access import get_account
from ..auth import CurrentUser, current_user
from ..db import get_db
from ..models import Account, AccountMember

router = APIRouter(tags=["sharing"])
EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
MAX_MEMBERS = 10


class InviteIn(BaseModel):
    email: str = Field(max_length=254)


class MemberOut(BaseModel):
    id: uuid.UUID
    email: str
    role: str
    status: str
    is_me: bool


class InviteOut(BaseModel):
    id: uuid.UUID
    account_name: str
    invited_by: str


def _me_email(user: CurrentUser) -> str:
    if not user.email:
        raise HTTPException(400, "Your login has no email address.")
    return user.email.strip().lower()


@router.get("/accounts/{account_id}/members", response_model=list[MemberOut])
def list_members(account_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    a = get_account(db, user, account_id)
    rows = db.scalars(select(AccountMember).where(AccountMember.account_id == a.id).order_by(AccountMember.created_at)).all()
    return [MemberOut(id=m.id, email=m.email, role=m.role, status=m.status, is_me=m.user_id == user.id) for m in rows]


@router.post("/accounts/{account_id}/members", response_model=MemberOut, status_code=201)
def invite(account_id: uuid.UUID, body: InviteIn, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Owner invites someone by email. They see the invite in Spendly when they log in with that email."""
    a = get_account(db, user, account_id, owner=True)
    if a.source == "bank":
        raise HTTPException(400, "Bank accounts can't be shared. Make a manual wallet to share instead.")
    email = body.email.strip().lower()
    if not EMAIL.match(email):
        raise HTTPException(422, "That email address doesn't look right.")
    me = _me_email(user)
    if email == me:
        raise HTTPException(400, "You're already in this wallet.")
    rows = db.scalars(select(AccountMember).where(AccountMember.account_id == a.id)).all()
    if any(m.email == email for m in rows):
        raise HTTPException(409, "That person is already invited.")
    if len(rows) >= MAX_MEMBERS:
        raise HTTPException(400, f"A wallet can have up to {MAX_MEMBERS} people.")
    if not any(m.role == "owner" for m in rows):  # first invite: record the owner as a member too
        db.add(AccountMember(account_id=a.id, email=me, user_id=user.id, role="owner", status="active", invited_by=user.id))
    m = AccountMember(account_id=a.id, email=email, role="member", status="pending", invited_by=user.id)
    db.add(m)
    db.commit()
    db.refresh(m)
    return MemberOut(id=m.id, email=m.email, role=m.role, status=m.status, is_me=False)


@router.delete("/accounts/{account_id}/members/{member_id}", status_code=204)
def remove_member(account_id: uuid.UUID, member_id: uuid.UUID, user: CurrentUser = Depends(current_user),
                  db: Session = Depends(get_db)):
    """The owner can remove anyone (or cancel an invite); a member can remove themselves (leave)."""
    a = get_account(db, user, account_id)
    m = db.get(AccountMember, member_id)
    if not m or m.account_id != a.id:
        raise HTTPException(404, "Member not found")
    if m.role == "owner":
        raise HTTPException(400, "The owner can't be removed. Delete the wallet instead.")
    if a.user_id != user.id and m.user_id != user.id:
        raise HTTPException(403, "Only the wallet's owner can remove other people.")
    db.delete(m)
    # Last member gone → the wallet is private again; tidy up the owner's row.
    if not db.scalar(select(AccountMember.id).where(AccountMember.account_id == a.id, AccountMember.role == "member",
                                                    AccountMember.id != m.id)):
        db.execute(delete(AccountMember).where(AccountMember.account_id == a.id, AccountMember.role == "owner"))
    db.commit()


@router.get("/invites", response_model=list[InviteOut])
def my_invites(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    if not user.email:
        return []
    rows = db.execute(
        select(AccountMember, Account).join(Account, Account.id == AccountMember.account_id)
        .where(AccountMember.email == user.email.strip().lower(), AccountMember.status == "pending")
    ).all()
    out = []
    for m, a in rows:
        owner = db.scalar(select(AccountMember.email).where(AccountMember.account_id == a.id, AccountMember.role == "owner"))
        out.append(InviteOut(id=m.id, account_name=a.name, invited_by=owner or "someone"))
    return out


def _my_invite(db: Session, user: CurrentUser, invite_id: uuid.UUID) -> AccountMember:
    m = db.get(AccountMember, invite_id)
    if not m or m.status != "pending" or m.email != _me_email(user):
        raise HTTPException(404, "Invite not found")
    return m


@router.post("/invites/{invite_id}/accept", status_code=204)
def accept(invite_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    m = _my_invite(db, user, invite_id)
    m.user_id = user.id
    m.status = "active"
    db.commit()


@router.post("/invites/{invite_id}/decline", status_code=204)
def decline(invite_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_my_invite(db, user, invite_id))
    db.commit()
