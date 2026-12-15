"""Request-scoped principal: derived from the signed cookie, role re-read from Mongo every call."""

from fastapi import Depends, HTTPException, Request

from lib.db import db
from lib.security import SESSION_COOKIE, decode_session_token


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    payload = decode_session_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    user = await db.users.find_one({"id": payload.get("sub")})
    if not user:
        raise HTTPException(status_code=401, detail="Account not found. Please sign in again.")
    return user


def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only.")
    return user
