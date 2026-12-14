"""Thin wrapper around the Enable Banking API (read-only access to bank accounts across Europe)."""
import datetime as dt
import time
from pathlib import Path

import httpx
import jwt

from ..config import settings

API = "https://api.enablebanking.com"
_jwt_cache: dict = {"token": None, "exp": 0}


def _app_token() -> str:
    """Every request is signed with a short-lived JWT made from your application's private key."""
    now = int(time.time())
    if _jwt_cache["token"] and _jwt_cache["exp"] - now > 300:
        return _jwt_cache["token"]
    if settings.enablebanking_private_key:  # pasted into an env var: "\n" may arrive as literal backslash-n
        key = settings.enablebanking_private_key.replace("\\n", "\n")
    else:
        key = Path(settings.enablebanking_key_path).expanduser().read_text()
    token = jwt.encode(
        {"iss": "enablebanking.com", "aud": "api.enablebanking.com", "iat": now, "exp": now + 3600},
        key, algorithm="RS256", headers={"kid": settings.enablebanking_app_id},
    )
    _jwt_cache.update(token=token, exp=now + 3600)
    return token


def _request(method: str, path: str, **kw) -> dict:
    r = httpx.request(method, f"{API}{path}", headers={"Authorization": f"Bearer {_app_token()}"}, timeout=30, **kw)
    r.raise_for_status()
    return r.json() if r.content else {}


def list_banks(country: str) -> list[dict]:
    return _request("GET", "/aspsps", params={"country": country, "psu_type": "personal"}).get("aspsps", [])


def start_auth(bank: str, country: str, state: str) -> str:
    """Returns the URL of the bank's login/consent page."""
    valid_until = dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=90)
    body = {
        "access": {"valid_until": valid_until.isoformat()},
        "aspsp": {"name": bank, "country": country},
        "state": state,
        "redirect_url": settings.enablebanking_redirect_uri,
        "psu_type": "personal",
    }
    return _request("POST", "/auth", json=body)["url"]


def create_session(code: str) -> dict:
    """Swap the one-time code for a session: session_id, accounts[], aspsp, access.valid_until."""
    return _request("POST", "/sessions", json={"code": code})


def get_session(session_id: str) -> dict:
    return _request("GET", f"/sessions/{session_id}")


def delete_session(session_id: str) -> None:
    try:
        _request("DELETE", f"/sessions/{session_id}")
    except httpx.HTTPError:
        pass  # consent may already be gone; we remove our copy anyway


def account_details(uid: str) -> dict:
    return _request("GET", f"/accounts/{uid}/details")


def balances(uid: str) -> list[dict]:
    return _request("GET", f"/accounts/{uid}/balances").get("balances", [])


def transactions(uid: str, date_from: dt.date) -> list[dict]:
    out, key = [], None
    for _ in range(20):  # follow pagination, with a safety limit
        params = {"date_from": date_from.isoformat(), **({"continuation_key": key} if key else {})}
        data = _request("GET", f"/accounts/{uid}/transactions", params=params)
        out += data.get("transactions", [])
        key = data.get("continuation_key")
        if not key:
            break
    return out
