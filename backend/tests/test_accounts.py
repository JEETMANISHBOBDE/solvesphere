from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json

import httpx
from pydantic import SecretStr
from sqlalchemy import update

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models.account import AccountSession
from tests.helpers import ADMIN_HEADERS, create_problem

PASSWORD = "an isolated test passphrase"
EMAIL = "test-account@example.test"
AUTH_ORIGIN = {"Origin": "http://localhost:3000"}


def register(client, email=EMAIL):
    return client.post("/api/account/register", headers=AUTH_ORIGIN, json={
        "email": email, "display_name": "Test Reader", "password": PASSWORD,
    })


def login(client, email=EMAIL, password=PASSWORD):
    return client.post("/api/account/login", headers=AUTH_ORIGIN, json={
        "email": email, "password": password,
    })


def test_register_rotates_hashed_session_and_logout_revokes_it(client):
    created = register(client, EMAIL.upper())
    assert created.status_code == 201
    assert created.json() == {"email": EMAIL, "display_name": "Test Reader", "email_verified": False}
    assert "httponly" in created.headers["set-cookie"].lower()
    assert "samesite=lax" in created.headers["set-cookie"].lower()
    first = client.cookies.get("solvesphere_session")

    assert login(client).status_code == 200
    second = client.cookies.get("solvesphere_session")
    assert first and second and first != second

    with SessionLocal() as session:
        assert session.get(AccountSession, second) is None
        assert session.get(AccountSession, sha256(second.encode()).hexdigest()) is not None

    client.cookies.clear()
    client.cookies.set("solvesphere_session", first)
    assert client.get("/api/account/me").status_code == 401
    client.cookies.clear()
    assert login(client).status_code == 200
    assert client.post("/api/account/logout", headers=AUTH_ORIGIN).status_code == 204
    assert client.get("/api/account/me").status_code == 401


def test_validation_and_incorrect_login_never_echo_passwords(client):
    validation = client.post("/api/account/register", json={
        "email": "invalid", "password": PASSWORD,
    })
    assert validation.status_code == 422
    assert PASSWORD not in validation.text
    assert register(client).status_code == 201
    assert register(client).status_code == 409
    assert login(client, password="incorrect").json() == login(client, email="absent@example.test").json()


def test_account_mutations_validate_origin_and_expired_sessions(client):
    assert register(client).status_code == 201
    denied = client.put("/api/account/library/tools/notion", headers={"Origin": "https://untrusted.example"})
    assert denied.status_code == 403
    with SessionLocal() as session:
        session.execute(update(AccountSession).values(expires_at=datetime.now(timezone.utc) - timedelta(days=1)))
        session.commit()
    assert client.get("/api/account/me").status_code == 401


def test_saved_library_is_idempotent_and_private(client):
    problem = create_problem(client).json()
    assert client.get("/api/account/library").status_code == 401

    assert register(client).status_code == 201
    problem_url = f"/api/account/library/problems/{problem['id']}"
    for _ in range(2):
        assert client.put(problem_url, headers=AUTH_ORIGIN).status_code == 204
        assert client.put("/api/account/library/tools/notion", headers=AUTH_ORIGIN).status_code == 204
    assert client.put("/api/account/library/tools/unknown").status_code == 404
    library = client.get("/api/account/library").json()
    assert [item["id"] for item in library["problems"]] == [problem["id"]]
    assert library["tools"] == ["notion"]
    assert library["submissions"] == []

    assert register(client, "different@example.test").status_code == 201
    assert client.get("/api/account/library").json() == {"problems": [], "tools": [], "submissions": []}

    assert login(client).status_code == 200
    assert client.delete(problem_url).status_code == 204
    assert client.delete("/api/account/library/tools/notion").status_code == 204
    assert client.get("/api/account/library").json() == {"problems": [], "tools": [], "submissions": []}


def test_owners_can_mark_their_signed_in_submissions_solved_and_reopen(client):
    assert register(client).status_code == 201
    posted = create_problem(client, is_anonymous=True).json()
    assert client.get("/api/account/library").json()["submissions"] == [posted]
    url = f"/api/account/submissions/{posted['id']}/status"
    status = client.patch(url, json={"status": "solved"}, headers=AUTH_ORIGIN)
    assert status.status_code == 200
    assert status.json()["status"] == "solved"
    public = client.get(f"/api/problems/{posted['id']}").json()
    assert public["is_anonymous"] is True
    assert public["status"] == "solved"
    assert "account_id" not in public and "email" not in public

    assert register(client, "another@example.test").status_code == 201
    assert client.patch(url, json={"status": "open"}).status_code == 404
    assert login(client).status_code == 200
    assert client.patch(url, json={"status": "open"}).json()["status"] == "open"


def test_reports_are_private_and_can_be_reviewed(client):
    problem = create_problem(client).json()
    url = f"/api/problems/{problem['id']}/reports"
    assert client.post(url, json={"reason": "spam"}).status_code == 401
    assert register(client).status_code == 201
    for _ in range(2):
        assert client.post(url, json={"reason": "spam", "details": "Repeated links"}).status_code == 204
    assert client.get("/api/moderation/reports").status_code == 403
    records = client.get("/api/moderation/reports", headers=ADMIN_HEADERS).json()
    assert len(records) == 1 and records[0]["problem_id"] == problem["id"]
    assert "account_id" not in records[0]
    assert client.post(f"/api/moderation/reports/{records[0]['id']}/review", headers=ADMIN_HEADERS).status_code == 204
    assert client.get("/api/moderation/reports", headers=ADMIN_HEADERS).json() == []


def test_recommendations_require_a_session_and_provider_configuration(client):
    payload = {"description": "I need to organize recurring tasks across multiple projects."}
    assert client.get("/api/recommendations/status").json() == {"available": False}
    assert client.post("/api/recommendations", json=payload).status_code == 401
    assert register(client).status_code == 201
    result = client.post("/api/recommendations", json=payload)
    assert result.status_code == 503


def test_recommendations_use_structured_catalog_matches_and_enforce_quota(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "openai_api_key", SecretStr("isolated-provider-test"))
    monkeypatch.setattr(settings, "openai_daily_limit", 1)
    payload = {"description": "I need to organize recurring tasks across multiple projects."}
    called = []

    def provider(url, **kwargs):
        called.append(url)
        assert url == "https://api.openai.com/v1/responses"
        assert kwargs["json"]["store"] is False
        assert kwargs["json"]["text"]["format"]["strict"] is True
        assert payload["description"] in kwargs["json"]["input"]
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "status": "completed", "output": [{"type": "message", "content": [
                {"type": "output_text", "text": json.dumps({
                    "summary": "Focus on recurring tasks.",
                    "tools": [{
                        "slug": "todoist", "reason": "Supports recurring tasks.",
                        "watch_for": "Check how your team shares projects.",
                    }],
                })}
            ]}],
        })

    monkeypatch.setattr("app.services.recommendation_service.httpx.post", provider)
    assert register(client).status_code == 201
    response = client.post("/api/recommendations", json=payload, headers=AUTH_ORIGIN)
    assert response.status_code == 200
    assert response.json()["source"] == "openai"
    assert response.json()["tools"][0]["slug"] == "todoist"
    assert client.post("/api/recommendations", json=payload, headers=AUTH_ORIGIN).status_code == 429
    assert len(called) == 1


def test_recommendation_provider_cannot_add_an_uncurated_tool(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "openai_api_key", SecretStr("isolated-provider-test"))

    def provider(url, **_):
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "status": "completed", "output": [{"type": "message", "content": [
                {"type": "output_text", "text": json.dumps({
                    "summary": "A result",
                    "tools": [{"slug": "outside-catalog", "reason": "A reason", "watch_for": "A caution"}],
                })}
            ]}],
        })

    monkeypatch.setattr("app.services.recommendation_service.httpx.post", provider)
    assert register(client).status_code == 201
    response = client.post("/api/recommendations", json={
        "description": "I need to organize recurring tasks across multiple projects.",
    })
    assert response.status_code == 502
    assert "outside-catalog" not in response.text

