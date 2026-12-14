from cryptography.fernet import Fernet

from ..config import settings


def _fernet() -> Fernet:
    if not settings.token_key:
        raise RuntimeError("TOKEN_KEY is not set")
    return Fernet(settings.token_key.encode())


def encrypt(value: str) -> str:
    return _fernet().encrypt(value.encode()).decode()


def decrypt(value: str) -> str:
    return _fernet().decrypt(value.encode()).decode()
