import datetime as dt
import re
import urllib.parse
import uuid

import httpx
import jwt
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import CurrentUser, current_user
from ..config import settings
from ..db import get_db
from ..models import Account, BankConnection
from ..services import enablebanking as eb
from ..services.bank_sync import session_id, sync_connection
from ..services.crypto import encrypt

router = APIRouter(prefix="/banks", tags=["banks"])

# Only send people back to the Spendly app itself (never to an arbitrary website).
SAFE_RETURN = re.compile(
    r"^(http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?/|exp://|exps://|mobile://|spendly://)"
)


class BankOut(BaseModel):
    id: uuid.UUID
    provider_name: str
    last_synced_at: dt.datetime | None
    accounts: int


def _require_config():
    if not settings.banks_ready:
        raise HTTPException(503, "Bank connections aren't set up on the server yet (Enable Banking keys missing in backend/.env).")


def _with_param(url: str, **params: str) -> str:
    sep = "&" if "?" in url else "?"
    return url + sep + urllib.parse.urlencode(params)


@router.get("", response_model=list[BankOut])
def list_banks(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(BankConnection, func.count(Account.id))
        .outerjoin(Account, Account.connection_id == BankConnection.id)
        .where(BankConnection.user_id == user.id)
        .group_by(BankConnection.id)
        .order_by(BankConnection.created_at)
    ).all()
    return [BankOut(id=c.id, provider_name=c.provider_name, last_synced_at=c.last_synced_at, accounts=n) for c, n in rows]


class Provider(BaseModel):
    name: str
    country: str
    logo: str | None = None
    beta: bool = False


@router.get("/providers", response_model=list[Provider])
def providers(country: str = Query(None, min_length=2, max_length=2), user: CurrentUser = Depends(current_user)):
    """Banks the user can connect to in their country."""
    _require_config()
    try:
        items = eb.list_banks((country or settings.bank_country).upper())
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Couldn't load the bank list: {e}") from e
    return [Provider(name=a["name"], country=a["country"], logo=a.get("logo"), beta=bool(a.get("beta"))) for a in items]


@router.get("/connect")
def connect(bank: str = Query(..., description="Bank name from /banks/providers"),
            country: str = Query(None, min_length=2, max_length=2),
            return_to: str = Query(..., description="Where to send the user after they log in to their bank"),
            user: CurrentUser = Depends(current_user)):
    """Step 1: give the app a link to the bank's login page."""
    _require_config()
    web_apps = [u.strip().rstrip("/") + "/" for u in settings.app_urls.split(",") if u.strip()]
    if not (SAFE_RETURN.match(return_to) or any(return_to.startswith(u) for u in web_apps)):
        raise HTTPException(400, "return_to must point back to the Spendly app")
    country = (country or settings.bank_country).upper()
    state = jwt.encode(
        {"sub": str(user.id), "rt": return_to, "bank": bank, "exp": dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=15)},
        settings.app_secret, algorithm="HS256",
    )
    try:
        return {"auth_url": eb.start_auth(bank, country, state)}
    except httpx.HTTPStatusError as e:
        raise HTTPException(502, f"The bank couldn't start the login: {e.response.text[:200]}") from e


@router.get("/callback", include_in_schema=False)
def callback(state: str, code: str | None = None, error: str | None = None, db: Session = Depends(get_db)):
    """Step 2: the bank sends the user's browser here after they approve (or cancel)."""
    _require_config()
    try:
        data = jwt.decode(state, settings.app_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        return HTMLResponse("<h3>This bank link has expired. Please go back to Spendly and try again.</h3>", status_code=400)
    return_to = data["rt"]
    if error or not code:
        return RedirectResponse(_with_param(return_to, bank="cancelled"))

    try:
        session = eb.create_session(code)
        valid_until = (session.get("access") or {}).get("valid_until")
        conn = BankConnection(
            user_id=uuid.UUID(data["sub"]),
            provider_name=(session.get("aspsp") or {}).get("name") or data.get("bank") or "Bank",
            provider_id=(session.get("aspsp") or {}).get("country", ""),
            access_token_enc=encrypt(session["session_id"]),  # the Enable Banking session id, encrypted
            expires_at=dt.datetime.fromisoformat(valid_until) if valid_until else dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=90),
        )
        db.add(conn)
        db.flush()
        new = sync_connection(db, conn)
    except httpx.HTTPError:
        db.rollback()
        return RedirectResponse(_with_param(return_to, bank="error"))
    return RedirectResponse(_with_param(return_to, bank="connected", added=str(new)))


@router.post("/sync")
def sync_all(user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Fetch new transactions from every connected bank."""
    _require_config()
    conns = db.scalars(select(BankConnection).where(BankConnection.user_id == user.id)).all()
    added, failed = 0, []
    for c in conns:
        try:
            added += sync_connection(db, c)
        except (httpx.HTTPError, RuntimeError):
            db.rollback()
            failed.append(c.provider_name)
    return {"new_transactions": added, "failed": failed}


@router.delete("/{connection_id}", status_code=204)
def disconnect(connection_id: uuid.UUID, user: CurrentUser = Depends(current_user), db: Session = Depends(get_db)):
    """Remove a bank: deletes its accounts and imported transactions from Spendly."""
    c = db.get(BankConnection, connection_id)
    if not c or c.user_id != user.id:
        raise HTTPException(404, "Bank connection not found")
    try:
        eb.delete_session(session_id(c))  # also withdraw the consent at the bank
    except RuntimeError:
        pass  # already expired
    db.delete(c)  # accounts → transactions are removed by ON DELETE CASCADE
    db.commit()
