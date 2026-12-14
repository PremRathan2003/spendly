import time
import uuid

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from .config import settings

bearer = HTTPBearer(auto_error=False)

# New Supabase projects sign logins with public/private keys. The public keys are published here.
JWKS_URL = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
_jwks: dict = {"keys": {}, "fetched_at": 0.0}


def _public_key(kid: str | None):
    """Return Supabase's public key for this token, fetched with httpx (which ships its own
    trusted certificates, so it works even when the system Python has none) and cached for an hour."""
    stale = time.time() - _jwks["fetched_at"] > 3600
    if stale or kid not in _jwks["keys"]:
        r = httpx.get(JWKS_URL, timeout=10)
        r.raise_for_status()
        _jwks["keys"] = {k["kid"]: jwt.PyJWK(k) for k in r.json().get("keys", []) if "kid" in k}
        _jwks["fetched_at"] = time.time()
    jwk = _jwks["keys"].get(kid)
    if jwk is None:
        raise jwt.InvalidTokenError("Unknown signing key")
    return jwk.key


class CurrentUser(BaseModel):
    id: uuid.UUID
    email: str | None = None


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> CurrentUser:
    """Checks the Supabase login token sent by the app and returns who is calling."""
    if creds is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not logged in")
    token = creds.credentials
    try:
        header = jwt.get_unverified_header(token)
        if header.get("alg") == "HS256":  # older projects: shared secret
            if not settings.supabase_jwt_secret:
                raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Server is missing SUPABASE_JWT_SECRET")
            payload = jwt.decode(token, settings.supabase_jwt_secret, algorithms=["HS256"], audience="authenticated")
        else:  # newer projects: ES256/RS256 signing keys
            payload = jwt.decode(token, _public_key(header.get("kid")), algorithms=["ES256", "RS256"],
                                 audience="authenticated")
    except HTTPException:
        raise
    except httpx.HTTPError as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Couldn't reach Supabase to verify login: {e}") from e
    except jwt.PyJWTError as e:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, f"Invalid or expired login: {e}") from e

    return CurrentUser(id=uuid.UUID(payload["sub"]), email=payload.get("email"))
