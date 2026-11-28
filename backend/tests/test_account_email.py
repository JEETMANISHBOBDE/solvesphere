import re
from datetime import datetime, timedelta, timezone
from hashlib import sha256

import pytest
from pydantic import ValidationError
from sqlalchemy import select, update

from app.core.config import Settings, get_settings
from app.core.database import SessionLocal
from app.models.account import AccountActionToken
from tests.test_accounts import AUTH_ORIGIN, EMAIL, PASSWORD, login, register

NEW_PASSWORD = "another isolated passphrase"
VERIFY = "/api/account/email/verify"
RESET = "/api/account/email/reset-password"
RESEND = "/api/account/email/verification-requests"
RECOVER = "/api/account/email/password-reset-requests"


@pytest.fixture
def messages(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "smtp_host", "localhost")
    monkeypatch.setattr(settings, "smtp_from", "mail@solvesphere.test")
    monkeypatch.setattr(settings, "smtp_mode", "none")
    mailbox = []
    monkeypatch.setattr("app.api.routes.account.deliver_account_email", mailbox.append)
    monkeypatch.setattr("app.services.account_email_service.deliver_account_email", mailbox.append)
    return mailbox


def token_from(message, path):
    link = re.search(rf"http://localhost:3000{path}#token=([A-Za-z0-9_-]{{43}})", message.get_content())
    assert link is not None
    return link.group(1)


def test_account_email_without_smtp_preserves_signup(client):
    assert client.get("/api/account/email/status").json() == {"available": False, "verification_required": False}
    assert register(client).status_code == 201
    assert client.get("/api/account/me").json()["email_verified"] is False
    assert client.post(RECOVER, json={"email": EMAIL}).status_code == 503


def test_required_verification_has_no_session_until_mailbox_and_password_are_proven(client, messages, monkeypatch):
    monkeypatch.setattr(get_settings(), "auth_require_verified_email", True)
    assert client.get("/api/account/email/status").json() == {"available": True, "verification_required": True}
    created = register(client)
    assert created.json() == {"email": EMAIL, "verification_required": True}
    assert "set-cookie" not in created.headers
    assert client.get("/api/account/me").status_code == 401
    assert login(client).json()["verification_required"] is True
    assert len(messages) == 1
    assert messages[0]["To"] == EMAIL
    token = token_from(messages[0], "/verify-email")

    with SessionLocal() as session:
        row = session.scalar(select(AccountActionToken))
        assert row.token_hash == sha256(token.encode()).hexdigest()
        assert row.token_hash != token

    assert client.post(VERIFY, json={"token": token, "password": "different password"}).status_code == 400
    assert client.post(VERIFY, json={"token": token, "password": PASSWORD}, headers=AUTH_ORIGIN).status_code == 204
    assert client.post(VERIFY, json={"token": token, "password": PASSWORD}).status_code == 400
    assert client.get("/api/account/me").status_code == 401
    assert login(client).json()["email_verified"] is True


def test_verification_resend_rotates_links_and_accepts_unknown_addresses(client, messages):
    assert register(client).status_code == 201
    first = token_from(messages[0], "/verify-email")
    unknown = client.post(RESEND, json={"email": "unknown@example.test"})
    known = client.post(RESEND, json={"email": EMAIL})
    assert known.status_code == unknown.status_code == 202
    assert known.json() == unknown.json() == {"accepted": True}
    assert len(messages) == 2
    second = token_from(messages[1], "/verify-email")
    assert first != second
    assert client.post(VERIFY, json={"token": first, "password": PASSWORD}).status_code == 400
    assert client.post(VERIFY, json={"token": second, "password": PASSWORD}).status_code == 204
    assert client.get("/api/account/me").json()["email_verified"] is True
    assert client.post(RESEND, json={"email": EMAIL}).status_code == 202
    assert len(messages) == 2


def test_password_reset_revokes_all_sessions_and_invalidates_other_links(client, messages):
    assert register(client).status_code == 201
    verification = token_from(messages[0], "/verify-email")
    first_session = client.cookies.get("solvesphere_session")
    client.cookies.clear()
    assert login(client).status_code == 200

    known = client.post(RECOVER, json={"email": EMAIL})
    unknown = client.post(RECOVER, json={"email": "someone-else@example.test"})
    assert known.status_code == unknown.status_code == 202
    assert known.json() == unknown.json() == {"accepted": True}
    assert len(messages) == 2

    token = token_from(messages[1], "/reset-password")
    assert client.post(VERIFY, json={"token": token, "password": PASSWORD}).status_code == 400
    assert client.post(RESET, json={"token": token, "password": "short"}).status_code == 422
    assert client.post(RESET, json={"token": token, "password": NEW_PASSWORD}).status_code == 204
    assert client.post(RESET, json={"token": token, "password": NEW_PASSWORD}).status_code == 400
    assert client.post(VERIFY, json={"token": verification, "password": PASSWORD}).status_code == 400

    assert client.get("/api/account/me").status_code == 401
    client.cookies.clear()
    client.cookies.set("solvesphere_session", first_session)
    assert client.get("/api/account/me").status_code == 401
    assert login(client).status_code == 401
    assert login(client, password=NEW_PASSWORD).json()["email_verified"] is True


def test_expired_links_are_rejected_and_bad_origins_cannot_request_email(client, messages):
    assert register(client).status_code == 201
    assert client.post(RECOVER, json={"email": EMAIL}, headers={"Origin": "https://untrusted.example"}).status_code == 403
    assert len(messages) == 1
    token = token_from(messages[0], "/verify-email")
    with SessionLocal() as session:
        session.execute(update(AccountActionToken).values(expires_at=datetime.now(timezone.utc) - timedelta(hours=1)))
        session.commit()
    assert client.post(VERIFY, json={"token": token, "password": PASSWORD}).status_code == 400


def test_email_requests_are_rate_limited_even_for_unknown_addresses(client, messages):
    for _ in range(4):
        assert client.post(RECOVER, json={"email": "unknown@example.test"}).status_code == 202
    result = client.post(RECOVER, json={"email": "unknown@example.test"})
    assert result.status_code == 429
    assert "retry-after" in result.headers
    assert not messages


def test_requiring_verification_needs_smtp_and_plain_smtp_is_loopback_only():
    with pytest.raises(ValidationError, match="Configure SMTP"):
        Settings(smtp_host="", auth_require_verified_email=True)
    with pytest.raises(ValidationError, match="Plain SMTP"):
        Settings(smtp_host="mail.example.test", smtp_mode="none", smtp_from="from@example.test")

