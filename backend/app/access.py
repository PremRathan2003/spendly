"""Who can see which accounts: your own, plus shared wallets you've joined."""
import uuid

from fastapi import HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .auth import CurrentUser
from .models import Account, AccountMember


def accessible_ids_query(user: CurrentUser):
    """SELECT of account ids this user may read and add to (usable inside .in_())."""
    joined = select(AccountMember.account_id).where(AccountMember.user_id == user.id, AccountMember.status == "active")
    return select(Account.id).where(or_(Account.user_id == user.id, Account.id.in_(joined)))


def get_account(db: Session, user: CurrentUser, account_id: uuid.UUID, *, owner: bool = False) -> Account:
    """The account, if this user can use it (or owns it, when owner=True). 404 otherwise, so ids can't be probed."""
    a = db.get(Account, account_id)
    if not a:
        raise HTTPException(404, "Account not found")
    if a.user_id == user.id:
        return a
    is_member = db.scalar(select(AccountMember.id).where(
        AccountMember.account_id == a.id, AccountMember.user_id == user.id, AccountMember.status == "active"))
    if not is_member:
        raise HTTPException(404, "Account not found")
    if owner:
        raise HTTPException(403, "Only the wallet's owner can do that.")
    return a
