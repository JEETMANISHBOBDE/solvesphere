"""Tests for search, filtering, discussions, votes and moderation."""

from tests.helpers import (
    ADMIN_HEADERS,
    PARTICIPANT_A,
    PARTICIPANT_B,
    create_problem,
    p_headers,
)


def add_comment(
    client,
    problem_id: int,
    *,
    body: str = "This is a helpful contribution to the discussion.",
    participant: str = PARTICIPANT_A,
    parent_id: int | None = None,
    author_name: str | None = None,
):
    payload: dict = {"body": body}
    if parent_id is not None:
        payload["parent_id"] = parent_id
    if author_name is not None:
        payload["author_name"] = author_name
    return client.post(
        f"/api/problems/{problem_id}/comments",
        json=payload,
        headers=p_headers(participant),
    )


def upvote(client, problem_id: int, participant: str = PARTICIPANT_A):
    return client.post(
        f"/api/problems/{problem_id}/vote", headers=p_headers(participant)
    )


def set_status(client, problem_id: int, status: str, headers=None):
    return client.patch(
        f"/api/problems/{problem_id}/status",
        json={"status": status},
        headers=ADMIN_HEADERS if headers is None else headers,
    )


# ---------------------------------------------------------------- search / filters


def test_search_matches_title_and_description(client):
    create_problem(client)
    create_problem(
        client,
        title="Invoices slip through the cracks every month",
        description="Freelance income arrives in three accounts and receipts are lost before tax season.",
        category="finance",
        severity="moderate",
        frequency="frequently",
    )

    by_title = client.get("/api/problems", params={"q": "invoices"}).json()
    by_description = client.get("/api/problems", params={"q": "front desk"}).json()
    no_match = client.get("/api/problems", params={"q": "quantum"}).json()

    assert by_title["total"] == 1
    assert by_title["items"][0]["category"] == "finance"
    assert by_description["total"] == 1
    assert no_match["total"] == 0
    assert no_match["items"] == []


def test_filter_by_category(client):
    create_problem(client)
    create_problem(
        client,
        title="A business problem about client approvals",
        category="business",
        severity="moderate",
    )

    body = client.get("/api/problems", params={"category": "business"}).json()

    assert body["total"] == 1
    assert all(item["category"] == "business" for item in body["items"])


def test_filter_by_severity_and_frequency(client):
    create_problem(client)
    create_problem(
        client,
        title="A minor but frequent annoyance every week",
        severity="low",
        frequency="frequently",
        category="lifestyle",
    )

    severe = client.get("/api/problems", params={"severity": "high"}).json()
    frequent = client.get("/api/problems", params={"frequency": "frequently"}).json()

    assert severe["total"] == 1
    assert severe["items"][0]["severity"] == "high"
    assert frequent["total"] == 1
    assert frequent["items"][0]["frequency"] == "frequently"


def test_filter_by_status_and_solved(client):
    solved_problem = create_problem(client).json()
    create_problem(client, title="Still open problem number one")
    create_problem(client, title="Still open problem number two")

    assert set_status(client, solved_problem["id"], "solved").status_code == 200

    solved = client.get("/api/problems", params={"status": "solved"}).json()
    solved_flag = client.get("/api/problems", params={"solved": True}).json()
    unsolved = client.get("/api/problems", params={"solved": False}).json()

    assert solved["total"] == 1
    assert solved["items"][0]["id"] == solved_problem["id"]
    assert solved_flag["total"] == 1
    assert unsolved["total"] == 2


def test_filters_combine_with_search(client):
    create_problem(client)
    create_problem(
        client,
        title="Clinic booking is still manual",
        category="healthcare",
        severity="low",
        description="Appointments are booked by phone and double bookings happen every week.",
    )
    create_problem(
        client,
        title="Clinic billing is hard to reconcile",
        category="finance",
        severity="high",
        description="Payments arrive by bank transfer and are reconciled in a spreadsheet.",
    )

    body = client.get(
        "/api/problems",
        params={"q": "clinic", "category": "healthcare", "severity": "high"},
    ).json()

    assert body["total"] == 1
    assert body["items"][0]["title"] == "Our clinic loses appointment calls during lunch"


def test_sort_by_popular(client):
    first = create_problem(client).json()
    second = create_problem(client, title="A less popular problem in the list").json()

    upvote(client, first["id"], PARTICIPANT_A)
    upvote(client, first["id"], PARTICIPANT_B)
    upvote(client, second["id"], PARTICIPANT_B)

    body = client.get("/api/problems", params={"sort": "popular"}).json()

    assert [item["id"] for item in body["items"]] == [first["id"], second["id"]]
    assert body["items"][0]["upvote_count"] == 2


def test_sort_by_most_discussed(client):
    quiet = create_problem(client).json()
    lively = create_problem(
        client, title="A problem with an active discussion"
    ).json()

    add_comment(client, lively["id"], participant=PARTICIPANT_A)
    add_comment(client, lively["id"], participant=PARTICIPANT_B)

    body = client.get("/api/problems", params={"sort": "discussed"}).json()

    assert [item["id"] for item in body["items"]] == [lively["id"], quiet["id"]]
    assert body["items"][0]["comment_count"] == 2


def test_pagination_metadata(client):
    for index in range(4):
        create_problem(client, title=f"Paged problem number {index}")

    body = client.get("/api/problems", params={"skip": 1, "limit": 2}).json()

    assert body["total"] == 4
    assert body["skip"] == 1
    assert body["limit"] == 2
    assert len(body["items"]) == 2


def test_invalid_filters_return_422(client):
    assert client.get("/api/problems", params={"category": "space"}).status_code == 422
    assert client.get("/api/problems", params={"sort": "random"}).status_code == 422
    assert client.get("/api/problems", params={"status": "done"}).status_code == 422


# ------------------------------------------------------------------- detail


def test_detail_includes_counts_and_vote_state(client):
    problem = create_problem(client).json()
    upvote(client, problem["id"], PARTICIPANT_A)

    anonymous_view = client.get(f"/api/problems/{problem['id']}").json()
    own_view = client.get(
        f"/api/problems/{problem['id']}", headers=p_headers(PARTICIPANT_A)
    ).json()

    assert anonymous_view["upvote_count"] == 1
    assert anonymous_view["has_upvoted"] is False
    assert own_view["has_upvoted"] is True
    assert own_view["status"] == "open"


def test_missing_problem_returns_404(client):
    for path in ("/api/problems/999999", "/api/problems/999999/comments"):
        response = client.get(path)
        assert response.status_code == 404


# ------------------------------------------------------------------ comments


def test_create_comment_and_list(client):
    problem = create_problem(client).json()

    created = add_comment(client, problem["id"], author_name="Priya S.")
    assert created.status_code == 201
    body = created.json()
    assert body["author_name"] == "Priya S."
    assert body["author_label"] == "Priya S."
    assert body["is_own"] is True
    assert body["helpful_count"] == 0
    assert body["parent_id"] is None

    listing = client.get(
        f"/api/problems/{problem['id']}/comments", headers=p_headers(PARTICIPANT_B)
    ).json()

    assert len(listing) == 1
    assert listing[0]["is_own"] is False
    assert listing[0]["replies"] == []

    detail = client.get(f"/api/problems/{problem['id']}").json()
    assert detail["comment_count"] == 1


def test_anonymous_comment_gets_stable_guest_label(client):
    problem = create_problem(client).json()
    first = add_comment(client, problem["id"]).json()
    second = add_comment(client, problem["id"], body="A second thought.").json()

    assert first["author_label"] == second["author_label"]
    assert first["author_label"].startswith("Guest ")
    assert len(first["author_label"]) == len("Guest ") + 4


def test_reply_creation_and_nesting(client):
    problem = create_problem(client).json()
    parent = add_comment(client, problem["id"]).json()

    reply = add_comment(
        client,
        problem["id"],
        body="We fixed this by adding a shared inbox for missed calls.",
        participant=PARTICIPANT_B,
        parent_id=parent["id"],
    )

    assert reply.status_code == 201
    assert reply.json()["parent_id"] == parent["id"]

    listing = client.get(f"/api/problems/{problem['id']}/comments").json()
    assert len(listing) == 1
    assert listing[0]["replies"][0]["body"].startswith("We fixed this")


def test_reply_depth_is_limited(client):
    problem = create_problem(client).json()
    parent = add_comment(client, problem["id"]).json()
    reply = add_comment(client, problem["id"], parent_id=parent["id"]).json()

    deep_reply = add_comment(client, problem["id"], parent_id=reply["id"])

    assert deep_reply.status_code == 422
    assert "one level" in deep_reply.json()["detail"]


def test_reply_to_unknown_parent_returns_404(client):
    problem = create_problem(client).json()

    response = add_comment(client, problem["id"], parent_id=999999)

    assert response.status_code == 404


def test_comment_validation(client):
    problem = create_problem(client).json()

    assert add_comment(client, problem["id"], body="x").status_code == 422
    assert add_comment(client, problem["id"], body="x" * 2001).status_code == 422
    assert add_comment(client, problem["id"]).status_code == 201


def test_comment_requires_participant_header(client):
    problem = create_problem(client).json()

    response = client.post(
        f"/api/problems/{problem['id']}/comments",
        json={"body": "No participant header here."},
    )

    assert response.status_code == 400


def test_invalid_participant_header_is_rejected(client):
    problem = create_problem(client).json()

    response = client.get(
        f"/api/problems/{problem['id']}/comments",
        headers={"X-Participant-Id": "short"},
    )

    assert response.status_code == 400


# ------------------------------------------------------------- helpful marks


def test_helpful_mark_toggle_and_duplicate_prevention(client):
    problem = create_problem(client).json()
    comment = add_comment(client, problem["id"], participant=PARTICIPANT_A).json()

    first = client.post(
        f"/api/comments/{comment['id']}/helpful", headers=p_headers(PARTICIPANT_B)
    )
    duplicate = client.post(
        f"/api/comments/{comment['id']}/helpful", headers=p_headers(PARTICIPANT_B)
    )

    assert first.status_code == 200
    assert first.json()["helpful_count"] == 1
    assert duplicate.json()["helpful_count"] == 1

    with_header = client.get(
        f"/api/problems/{problem['id']}/comments",
        headers=p_headers(PARTICIPANT_B),
    ).json()
    assert with_header[0]["has_helped"] is True
    assert with_header[0]["helpful_count"] == 1

    removed = client.delete(
        f"/api/comments/{comment['id']}/helpful", headers=p_headers(PARTICIPANT_B)
    )
    assert removed.status_code == 200
    assert removed.json()["helpful_count"] == 0


def test_cannot_mark_own_comment_helpful(client):
    problem = create_problem(client).json()
    comment = add_comment(client, problem["id"], participant=PARTICIPANT_A).json()

    response = client.post(
        f"/api/comments/{comment['id']}/helpful", headers=p_headers(PARTICIPANT_A)
    )

    assert response.status_code == 422
    assert "your own" in response.json()["detail"]


def test_helpful_unknown_comment_returns_404(client):
    response = client.post(
        "/api/comments/999999/helpful", headers=p_headers(PARTICIPANT_A)
    )

    assert response.status_code == 404


# ------------------------------------------------------------------- votes


def test_upvote_toggle_and_duplicate_prevention(client):
    problem = create_problem(client).json()

    first = upvote(client, problem["id"], PARTICIPANT_A)
    duplicate = upvote(client, problem["id"], PARTICIPANT_A)
    second = upvote(client, problem["id"], PARTICIPANT_B)

    assert first.status_code == 200
    assert first.json()["upvote_count"] == 1
    assert duplicate.json()["upvote_count"] == 1
    assert second.json()["upvote_count"] == 2

    removed = client.delete(
        f"/api/problems/{problem['id']}/vote", headers=p_headers(PARTICIPANT_A)
    )
    removed_again = client.delete(
        f"/api/problems/{problem['id']}/vote", headers=p_headers(PARTICIPANT_A)
    )

    assert removed.json()["upvote_count"] == 1
    assert removed.json()["upvoted"] is False
    assert removed_again.json()["upvote_count"] == 1


def test_upvote_requires_participant_and_existing_problem(client):
    problem = create_problem(client).json()

    assert client.post(f"/api/problems/{problem['id']}/vote").status_code == 400
    assert (
        client.post(
            "/api/problems/999999/vote", headers=p_headers(PARTICIPANT_A)
        ).status_code
        == 404
    )


# ------------------------------------------------------------------ status


def test_status_requires_admin_key(client):
    problem = create_problem(client).json()

    no_key = client.patch(
        f"/api/problems/{problem['id']}/status", json={"status": "solved"}
    )
    wrong_key = client.patch(
        f"/api/problems/{problem['id']}/status",
        json={"status": "solved"},
        headers={"X-Admin-Key": "not-the-key"},
    )

    assert no_key.status_code == 403
    assert wrong_key.status_code == 403


def test_admin_can_update_status(client):
    problem = create_problem(client).json()

    response = set_status(client, problem["id"], "solution_proposed")

    assert response.status_code == 200
    assert response.json()["status"] == "solution_proposed"

    detail = client.get(f"/api/problems/{problem['id']}").json()
    assert detail["status"] == "solution_proposed"


def test_invalid_status_is_rejected(client):
    problem = create_problem(client).json()

    response = set_status(client, problem["id"], "almost_solved")

    assert response.status_code == 422


# ------------------------------------------------------------------- stats


def test_problem_stats_and_community_stats(client):
    problem = create_problem(client).json()
    upvote(client, problem["id"], PARTICIPANT_A)
    upvote(client, problem["id"], PARTICIPANT_B)
    comment = add_comment(client, problem["id"], participant=PARTICIPANT_A).json()
    client.post(
        f"/api/comments/{comment['id']}/helpful", headers=p_headers(PARTICIPANT_B)
    )
    set_status(client, problem["id"], "solved")

    stats = client.get(f"/api/problems/{problem['id']}/stats").json()
    community = client.get("/api/community/stats").json()

    assert stats == {
        "problem_id": problem["id"],
        "status": "solved",
        "upvotes": 2,
        "comments": 1,
        "helpful_marks": 1,
    }
    assert community["problems"] == 1
    assert community["solved"] == 1
    assert community["comments"] == 1
    assert community["upvotes"] == 2


def test_stats_for_missing_problem_returns_404(client):
    assert client.get("/api/problems/999999/stats").status_code == 404
