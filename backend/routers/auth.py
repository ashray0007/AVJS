"""Patient + admin authentication: register/login with phone OR email, httpOnly cookie sessions."""

import re
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from pymongo.errors import DuplicateKeyError

from lib.db import db
from lib.deps import get_current_user
from lib.security import (
    SESSION_COOKIE,
    SESSION_TTL,
    create_session_token,
    hash_password,
    verify_password,
)
from models.auth import AdminLoginCreate, LoginCreate, OkOut, RegisterCreate, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _digits_only(value: str) -> str:
    return re.sub(r"\D", "", value)


def _set_session(response: Response, user: dict) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        create_session_token(user["id"], user["role"]),
        max_age=int(SESSION_TTL.total_seconds()),
        httponly=True,
        samesite="lax",
        path="/",
    )


def _user_out(doc: dict) -> UserOut:
    return UserOut(
        id=doc["id"],
        full_name=doc["full_name"],
        phone=doc.get("phone"),
        email=doc.get("email"),
        role=doc.get("role", "patient"),
        account_type=doc.get("account_type", "phone"),
        created_at=doc["created_at"],
    )


@router.post("/register", response_model=UserOut)
async def register(payload: RegisterCreate, response: Response):
    phone = _digits_only(payload.phone) if payload.phone else None
    email = payload.email.strip().lower() if payload.email and payload.email.strip() else None
    if not phone and not email:
        raise HTTPException(status_code=400, detail="Register with a 10-digit mobile number or an email ID.")
    if phone and len(phone) != 10:
        raise HTTPException(status_code=400, detail="Enter a valid 10-digit mobile number.")
    if email and not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    doc = {
        "id": str(uuid.uuid4()),
        "full_name": payload.full_name.strip(),
        "password_hash": hash_password(payload.password),
        "role": "patient",
        "account_type": "phone" if phone else "email",
        "created_at": datetime.now(timezone.utc),
    }
    if phone:  # omit absent keys: sparse unique indexes treat a present None as a value
        doc["phone"] = phone
    if email:
        doc["email"] = email

    try:
        await db.users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=400,
            detail="This mobile number or email is already registered — please sign in instead.",
        )
    _set_session(response, doc)
    return _user_out(doc)


@router.post("/login", response_model=UserOut)
async def login(payload: LoginCreate, response: Response):
    identifier = payload.identifier.strip()
    digits = _digits_only(identifier)
    if "@" in identifier:
        query: dict = {"email": identifier.lower()}
    elif len(digits) == 10:
        query = {"phone": digits}
    else:
        raise HTTPException(status_code=400, detail="Enter your 10-digit mobile number or your email ID.")
    user = await db.users.find_one(query)
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Mobile number/email or password is incorrect.")
    _set_session(response, user)
    return _user_out(user)


@router.post("/admin/login", response_model=UserOut)
async def admin_login(payload: AdminLoginCreate, response: Response):
    email = payload.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid admin email or password.")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="This login is for camp administrators only.")
    _set_session(response, user)
    return _user_out(user)


@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return _user_out(user)


@router.post("/logout", response_model=OkOut)
async def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE, path="/")
    return OkOut()
