"""Password hashing + signed session tokens (httpOnly cookie sessions)."""

import os
from datetime import datetime, timedelta, timezone

import jwt
from passlib.context import CryptContext

SESSION_COOKIE = "camp_session"
SESSION_TTL = timedelta(days=7)

_pwd = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def hash_password(plain: str) -> str:
    return _pwd.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return _pwd.verify(plain, hashed)


def _secret() -> str:
    # SESSION_SECRET lives in backend/.env; the fallback keeps a dev import from crashing.
    return os.environ.get("SESSION_SECRET", "dev-only-insecure-secret")


def create_session_token(user_id: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": user_id, "role": role, "iat": now, "exp": now + SESSION_TTL},
        _secret(),
        algorithm="HS256",
    )


def decode_session_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, _secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
