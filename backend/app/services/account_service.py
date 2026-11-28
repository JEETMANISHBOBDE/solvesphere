import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from time import time

from fastapi import HTTPException, Request
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.account import Account, AccountSession, RequestQuota
from app.schemas.account import Credentials, RegisterAccount

SESSION_NAME = "solvesphere_session"
SESSION_DURATION = timedelta(days=14)


def _derive_password(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=2**15, r=8, p=3, maxmem=64 * 1024**2
    )


def digest_secret(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def insert_for_session(session: Session, model):
    return (sqlite_insert if session.get_bind().dialect.name == "sqlite" else pg_insert)(model)


def reserve_request(session: Session, key: str, *, limit: int, seconds: int) -> None:
    now = int(time())
    window = now // seconds
    expires = (window + 1) * seconds
    statement = insert_for_session(session, RequestQuota).values(
        key=digest_secret(key), window=window, count=1, expires_at=expires
    )
    statement = statement.on_conflict_do_update(
        index_elements=[RequestQuota.key, RequestQuota.window],
        set_={"count": RequestQuota.count + 1},
        where=RequestQuota.count < limit,
    ).returning(RequestQuota.count)
    count = session.scalar(statement)
    # Occasionally prune expired rows without relying on a background process.
    if secrets.randbelow(128) == 0:
        session.execute(delete(RequestQuota).where(RequestQuota.expires_at <= now))
    session.commit()
    if count is None:
        raise HTTPException(
            429, "Too many requests. Try again later.",
            headers={"Retry-After": str(expires - now)},
        )


def validate_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin is not None and origin not in get_settings().cors_origin_list:
        raise HTTPException(403, "This origin is not allowed.")
    if request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403, "Open SolveSphere from its main website.")


def client_address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def hash_password(password: str) -> str:
    if not 12 <= len(password) <= 128 or not password.strip():
        raise HTTPException(422, "Use a password between 12 and 128 characters.")
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}:{_derive_password(password, salt).hex()}"


def password_matches(password: str, password_hash: str | None) -> bool:
    if len(password) > 128:
        return False
    salt, expected = password_hash.split(":", maxsplit=1) if password_hash else ("00" * 16, "00" * 64)
    return secrets.compare_digest(_derive_password(password, bytes.fromhex(salt)).hex(), expected)


def create_account(session: Session, credentials: RegisterAccount) -> Account:
    entry = Account(
        email=credentials.email,
        display_name=credentials.display_name,
        password_hash=hash_password(credentials.password.get_secret_value()),
    )
    session.add(entry)
    try:
        session.flush()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(409, "An account already uses this email address.") from exc
    return entry


def authenticate(session: Session, credentials: Credentials) -> Account:
    password = credentials.password.get_secret_value()
    # Keep password verification and issuing a session ordered against a concurrent reset.
    account = session.scalar(select(Account).where(Account.email == credentials.email).with_for_update())
    valid = password_matches(password, account.password_hash if account else None)
    if account is None or not valid:
        raise HTTPException(401, "The email or password is incorrect.")
    return account


def issue_session(session: Session, account: Account, previous: str | None) -> str:
    now = datetime.now(timezone.utc)
    if previous:
        session.execute(delete(AccountSession).where(AccountSession.token_hash == digest_secret(previous)))
    session.execute(delete(AccountSession).where(AccountSession.expires_at <= now))
    token = secrets.token_urlsafe(32)
    session.add(AccountSession(
        token_hash=digest_secret(token),
        account_id=account.id,
        expires_at=now + SESSION_DURATION,
    ))
    session.commit()
    return token


def end_session(session: Session, token: str | None) -> None:
    if token:
        session.execute(delete(AccountSession).where(AccountSession.token_hash == digest_secret(token)))
        session.commit()


def find_signed_in_account(session: Session, request: Request) -> Account | None:
    token = request.cookies.get(SESSION_NAME)
    account = None
    if token:
        account = session.scalar(
            select(Account)
            .join(AccountSession, AccountSession.account_id == Account.id)
            .where(
                AccountSession.token_hash == digest_secret(token),
                AccountSession.expires_at > datetime.now(timezone.utc),
            )
        )
    if account and get_settings().auth_require_verified_email and not account.email_verified:
        return None
    return account


def get_signed_in_account(session: Session, request: Request) -> Account:
    account = find_signed_in_account(session, request)
    if account is None:
        raise HTTPException(401, "Sign in to continue.")
    return account

