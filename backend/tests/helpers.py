"""Shared fixtures for API tests."""

from typing import Any

PARTICIPANT_A = "participant-a-0001"
PARTICIPANT_B = "participant-b-0002"
ADMIN_API_KEY = "test-admin-key"
ADMIN_HEADERS = {"X-Admin-Key": ADMIN_API_KEY}

VALID_PROBLEM: dict[str, Any] = {
    "title": "Our clinic loses appointment calls during lunch",
    "description": (
        "The front desk is unstaffed between 12:30 and 13:30, so roughly a fifth "
        "of appointment calls go unanswered and patients rarely call back."
    ),
    "category": "healthcare",
    "target_audience": "Small clinics with two to ten staff",
    "frequency": "daily",
    "severity": "high",
    "attempted_solutions": "A paper logbook and a shared spreadsheet.",
    "desired_solution": "existing_tool",
    "is_anonymous": False,
}


def create_problem(client, **overrides: Any):
    payload = {**VALID_PROBLEM, **overrides}
    return client.post("/api/problems", json=payload)


def p_headers(participant: str) -> dict[str, str]:
    return {"X-Participant-Id": participant}
