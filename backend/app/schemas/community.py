from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ProblemStatus

COMMENT_MIN_LENGTH = 2
COMMENT_MAX_LENGTH = 2_000
AUTHOR_NAME_MAX_LENGTH = 60
PARTICIPANT_MIN_LENGTH = 8
PARTICIPANT_MAX_LENGTH = 64


class CommentCreate(BaseModel):
    body: str = Field(
        min_length=COMMENT_MIN_LENGTH,
        max_length=COMMENT_MAX_LENGTH,
        description="The contribution to the discussion.",
        examples=["We solved this by routing missed calls into a shared inbox."],
    )
    parent_id: int | None = Field(
        default=None,
        ge=1,
        description="Reply to this comment id (one level of nesting).",
    )
    author_name: str | None = Field(
        default=None,
        max_length=AUTHOR_NAME_MAX_LENGTH,
        description="Optional display name for guest contributors.",
        examples=["Priya S."],
    )

    @field_validator("body", mode="before")
    @classmethod
    def strip_body(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("author_name", mode="before")
    @classmethod
    def normalise_author_name(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        cleaned = value.strip()
        return cleaned or None


class CommentRead(BaseModel):
    id: int
    problem_id: int
    parent_id: int | None
    body: str
    author_name: str | None
    author_label: str
    created_at: datetime
    is_own: bool
    helpful_count: int
    has_helped: bool
    replies: list[CommentRead] = Field(default_factory=list)


CommentRead.model_rebuild()


class VoteResponse(BaseModel):
    problem_id: int
    upvoted: bool
    upvote_count: int


class HelpfulResponse(BaseModel):
    comment_id: int
    helpful: bool
    helpful_count: int


class ProblemStats(BaseModel):
    problem_id: int
    status: ProblemStatus
    upvotes: int
    comments: int
    helpful_marks: int


class CommunityStats(BaseModel):
    problems: int
    solved: int
    comments: int
    upvotes: int


class StatusUpdate(BaseModel):
    status: ProblemStatus
