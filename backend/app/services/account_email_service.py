import logging
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.headerregistry import Address
from email.message import EmailMessage
from typing import Literal

from fastapi import HTTPException
from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models.account import Account, AccountActionToken, AccountSession
from app.services.account_service import digest_secret, hash_password, insert_for_session, password_matches

logger = logging.getLogger(__name__)

EmailPurpose = Literal["verify_email", "reset_password"]
EMAIL_LIFETIME = {"verify_email": timedelta(hours=24), "reset_password": timedelta(minutes=30)}
EMAIL_ROUTE = {"verify_email": "/verify-email", "reset_password": "/reset-password"}


def prepare_account_email(session: Session, account: Account, purpose: EmailPurpose) -> EmailMessage:
    settings = get_settings()
    token = secrets.token_urlsafe(32)
    fields = {
        "token_hash": digest_secret(token),
        "expires_at": datetime.now(timezone.utc) + EMAIL_LIFETIME[purpose],
    }
    statement = insert_for_session(session, AccountActionToken).values(
        account_id=account.id, purpose=purpose, **fields
    )
    session.execute(statement.on_conflict_do_update(
        index_elements=[AccountActionToken.account_id, AccountActionToken.purpose], set_=fields,
    ))

    link = f"{settings.frontend_origin.rstrip('/')}{EMAIL_ROUTE[purpose]}#token={token}"
    message = EmailMessage()
    message["From"] = Address("SolveSphere", addr_spec=settings.smtp_from)
    message["To"] = account.email
    if purpose == "verify_email":
        message["Subject"] = "Verify your SolveSphere email"
        message.set_content(
            "Use this link within 24 hours to verify your email address. "
            "You’ll be asked for the password you chose when signing up.\n\n"
            f"{link}\n\nYou can ignore this email if you didn’t request it."
        )
    else:
        message["Subject"] = "Reset your SolveSphere password"
        message.set_content(
            "Use this link within 30 minutes to choose a new password.\n\n"
            f"{link}\n\nYou can ignore this email if you didn’t request it."
        )
    return message


def deliver_account_email(message: EmailMessage) -> None:
    settings = get_settings()
    context = ssl.create_default_context()
    try:
        connection = (
            smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=8, context=context)
            if settings.smtp_mode == "implicit"
            else smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=8)
        )
        with connection as relay:
            if settings.smtp_mode == "starttls":
                relay.starttls(context=context)
            if settings.smtp_username:
                relay.login(settings.smtp_username, settings.smtp_password.get_secret_value())
            relay.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        logger.warning("Account email delivery failed (%s)", type(exc).__name__)


def send_requested_email(email: str, purpose: EmailPurpose) -> None:
    # Lookups and delivery run after the generic response is sent, whether the address exists or not.
    try:
        with SessionLocal() as session:
            account = session.scalar(select(Account).where(Account.email == email).with_for_update())
            if account is None or (purpose == "verify_email" and account.email_verified):
                return
            message = prepare_account_email(session, account, purpose)
            session.commit()
    except SQLAlchemyError as exc:
        logger.warning("Could not prepare an account email (%s)", type(exc).__name__)
        return
    deliver_account_email(message)


def complete_email_action(session: Session, token: str, password: str, purpose: EmailPurpose) -> None:
    invalid = "This link is no longer valid. Request a new link and try again."
    token_hash = digest_secret(token)
    account_id = session.scalar(
        select(AccountActionToken.account_id).where(
            AccountActionToken.token_hash == token_hash,
            AccountActionToken.purpose == purpose,
            AccountActionToken.expires_at > datetime.now(timezone.utc),
        )
    )
    if account_id is None:
        raise HTTPException(400, invalid)

    account = session.scalar(select(Account).where(Account.id == account_id).with_for_update())
    if account is None:
        raise HTTPException(400, invalid)
    if purpose == "verify_email" and not password_matches(password, account.password_hash):
        raise HTTPException(400, "The password doesn’t match this account.")

    consumed = session.scalar(
        delete(AccountActionToken).where(
            AccountActionToken.token_hash == token_hash,
            AccountActionToken.purpose == purpose,
            AccountActionToken.expires_at > datetime.now(timezone.utc),
        ).returning(AccountActionToken.account_id)
    )
    if consumed is None:
        raise HTTPException(400, invalid)

    if purpose == "reset_password":
        account.password_hash = hash_password(password)
        session.execute(delete(AccountSession).where(AccountSession.account_id == account.id))
        session.execute(delete(AccountActionToken).where(AccountActionToken.account_id == account.id))
    if not account.email_verified:
        account.email_verified_at = datetime.now(timezone.utc)
    session.commit()

