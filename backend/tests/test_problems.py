"""API contract tests for problem submission and retrieval."""

import pytest

from tests.helpers import VALID_PROBLEM, create_problem


def test_health_endpoint(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "ok"


def test_submit_problem_returns_created_record(client):
    response = create_problem(client)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["title"] == VALID_PROBLEM["title"]
    assert data["category"] == "healthcare"
    assert data["frequency"] == "daily"
    assert data["severity"] == "high"
    assert data["desired_solution"] == "existing_tool"
    assert data["is_anonymous"] is False
    assert data["status"] == "open"
    assert data["created_at"]


def test_submit_anonymous_problem(client):
    response = create_problem(client, is_anonymous=True)

    assert response.status_code == 201
    assert response.json()["is_anonymous"] is True


def test_submit_trims_whitespace(client):
    response = create_problem(client, title="   A title with padding around it   ")

    assert response.status_code == 201
    assert response.json()["title"] == "A title with padding around it"


def test_attempted_solutions_is_optional(client):
    payload = {
        key: value
        for key, value in VALID_PROBLEM.items()
        if key != "attempted_solutions"
    }

    response = client.post("/api/problems", json=payload)

    assert response.status_code == 201
    assert response.json()["attempted_solutions"] == ""


def test_submit_rejects_short_title(client):
    response = create_problem(client, title="Help")

    assert response.status_code == 422
    fields = [error["loc"][-1] for error in response.json()["detail"]]
    assert "title" in fields


def test_submit_rejects_long_title(client):
    response = create_problem(client, title="x" * 121)

    assert response.status_code == 422
    fields = [error["loc"][-1] for error in response.json()["detail"]]
    assert "title" in fields


def test_submit_rejects_short_description(client):
    response = create_problem(client, description="Too short.")

    assert response.status_code == 422
    fields = [error["loc"][-1] for error in response.json()["detail"]]
    assert "description" in fields


def test_submit_rejects_unknown_category(client):
    response = create_problem(client, category="space-travel")

    assert response.status_code == 422
    fields = [error["loc"][-1] for error in response.json()["detail"]]
    assert "category" in fields


def test_submit_rejects_unknown_frequency(client):
    response = create_problem(client, frequency="hourly")

    assert response.status_code == 422
    fields = [error["loc"][-1] for error in response.json()["detail"]]
    assert "frequency" in fields


def test_submit_requires_core_fields(client):
    response = client.post("/api/problems", json={"title": "Only a title"})

    assert response.status_code == 422
    missing = {
        error["loc"][-1]
        for error in response.json()["detail"]
        if error["type"] == "missing"
    }
    assert {
        "description",
        "category",
        "target_audience",
        "frequency",
        "severity",
        "desired_solution",
    } <= missing


def test_list_problems_returns_newest_first(client):
    first = create_problem(client, title="A first problem worth reading").json()
    second = create_problem(client, title="A second problem worth reading").json()

    response = client.get("/api/problems")

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert body["total_submitted"] == 2
    assert body["page"] == 1
    assert body["total_pages"] == 1
    assert body["skip"] == 0
    assert body["limit"] == 12
    assert [item["id"] for item in body["items"]] == [second["id"], first["id"]]
    assert body["items"][0]["upvote_count"] == 0
    assert body["items"][0]["comment_count"] == 0


def test_list_problems_supports_pagination(client):
    for index in range(3):
        create_problem(client, title=f"Paginated problem number {index}")

    response = client.get("/api/problems", params={"skip": 1, "limit": 2})

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["skip"] == 1
    assert body["limit"] == 2
    assert len(body["items"]) == 2


def test_list_problems_rejects_bad_pagination(client):
    assert client.get("/api/problems", params={"limit": 0}).status_code == 422
    assert client.get("/api/problems", params={"limit": 51}).status_code == 422
    assert client.get("/api/problems", params={"skip": -1}).status_code == 422


def test_list_problems_empty(client):
    body = client.get("/api/problems").json()

    assert body == {
        "items": [],
        "total": 0,
        "total_submitted": 0,
        "page": 1,
        "skip": 0,
        "limit": 12,
        "total_pages": 0,
    }


def test_search_matches_title_description_and_multiple_keywords(client):
    matching = create_problem(
        client,
        title="Dispatch crews lose calls",
        description="A voicemail backlog leaves afternoon requests unanswered.",
    ).json()
    create_problem(client, title="Dispatch routing is difficult")

    for search in ("lose CALLS", "VOICEmaIL", "voicemail crews"):
        response = client.get("/api/problems", params={"search": search})
        assert response.status_code == 200
        body = response.json()
        assert [item["id"] for item in body["items"]] == [matching["id"]]
        assert body["total"] == 1
        assert body["total_submitted"] == 2

    assert client.get("/api/problems", params={"q": "lose calls"}).json()["total"] == 1


def test_search_treats_sql_wildcards_as_literal_keywords(client):
    create_problem(client, title="Percent sign 100% blocks export")
    create_problem(client, title="Percent sign 1000 blocks export")

    body = client.get("/api/problems", params={"search": "100%"}).json()
    assert [item["title"] for item in body["items"]] == ["Percent sign 100% blocks export"]


def test_category_filter_exposes_total_submissions_and_anonymous_state(client):
    anonymous = create_problem(client, category="finance", is_anonymous=True).json()
    create_problem(client, category="education")

    filtered = client.get("/api/problems", params={"category": "finance"}).json()
    assert filtered["total"] == 1
    assert filtered["total_submitted"] == 2
    assert filtered["items"][0]["id"] == anonymous["id"]
    assert filtered["items"][0]["is_anonymous"] is True
    assert "author" not in filtered["items"][0]

    empty = client.get("/api/problems", params={"category": "business"}).json()
    assert empty["total"] == 0
    assert empty["total_submitted"] == 2
    assert empty["items"] == []


def test_sort_oldest_and_severity_with_newest_as_tiebreaker(client):
    records = [
        create_problem(client, title=f"Impact fixture number {index}", severity=severity).json()
        for index, severity in enumerate(("low", "high", "severe", "high", "moderate"))
    ]
    ids = [problem["id"] for problem in records]
    expected = {
        "newest": ids[::-1],
        "oldest": ids,
        "severity": [ids[2], ids[3], ids[1], ids[4], ids[0]],
    }

    for sort, ordered_ids in expected.items():
        body = client.get("/api/problems", params={"sort": sort}).json()
        assert [item["id"] for item in body["items"]] == ordered_ids


def test_page_pagination_including_last_and_out_of_range_pages(client):
    ids = [
        create_problem(client, title=f"Page-based problem {index}").json()["id"]
        for index in range(5)
    ]

    for page, expected_ids in ((1, ids[:2]), (2, ids[2:4]), (3, ids[4:]), (4, [])):
        body = client.get(
            "/api/problems", params={"page": page, "limit": 2, "sort": "oldest"}
        ).json()
        assert [item["id"] for item in body["items"]] == expected_ids
        assert body["page"] == page
        assert body["limit"] == 2
        assert body["total"] == 5
        assert body["total_pages"] == 3


@pytest.mark.parametrize(
    "params",
    [
        {"search": ""},
        {"search": "a" * 121},
        {"category": "unknown"},
        {"sort": "unknown"},
        {"page": 0},
        {"page": "1x"},
        {"page": 2_147_483_648},
        {"page": 1, "skip": 0},
    ],
)
def test_list_problems_rejects_invalid_query_parameters(client, params):
    assert client.get("/api/problems", params=params).status_code == 422


def test_get_problem_by_id(client):
    created = create_problem(client).json()

    response = client.get(f"/api/problems/{created['id']}")

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == created["id"]
    assert body["title"] == created["title"]
    assert body["status"] == "open"
    assert body["upvote_count"] == 0
    assert body["comment_count"] == 0
    assert body["has_upvoted"] is False


def test_get_missing_problem_returns_404(client):
    response = client.get("/api/problems/999999")

    assert response.status_code == 404
    assert "was not found" in response.json()["detail"]


def test_get_problem_rejects_invalid_id(client):
    response = client.get("/api/problems/0")

    assert response.status_code == 422
