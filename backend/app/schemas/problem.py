from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import (
    DesiredSolution,
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemStatus,
)

# Shared limits — keep in sync with the frontend (src/lib/api/problems.ts).
TITLE_MIN_LENGTH = 8
TITLE_MAX_LENGTH = 120
DESCRIPTION_MIN_LENGTH = 40
DESCRIPTION_MAX_LENGTH = 5_000
AUDIENCE_MIN_LENGTH = 3
AUDIENCE_MAX_LENGTH = 200
ATTEMPTED_MAX_LENGTH = 2_000


class ProblemBase(BaseModel):
    title: str = Field(
        min_length=TITLE_MIN_LENGTH,
        max_length=TITLE_MAX_LENGTH,
        description="Short, specific summary of the problem.",
        examples=["I lose track of client invoices every month"],
    )
    description: str = Field(
        min_length=DESCRIPTION_MIN_LENGTH,
        max_length=DESCRIPTION_MAX_LENGTH,
        description="Full context: what happens, when, and what it costs you.",
    )
    category: ProblemCategory = Field(description="The area this problem belongs to.")
    target_audience: str = Field(
        min_length=AUDIENCE_MIN_LENGTH,
        max_length=AUDIENCE_MAX_LENGTH,
        description="Who else experiences this problem.",
        examples=["Freelancers and small design studios"],
    )
    frequency: ProblemFrequency = Field(description="How often the problem occurs.")
    severity: ProblemSeverity = Field(
        description="How strongly the problem affects daily life."
    )
    attempted_solutions: str = Field(
        default="",
        max_length=ATTEMPTED_MAX_LENGTH,
        description="Workarounds or tools the person has already tried (optional).",
    )
    desired_solution: DesiredSolution = Field(
        description="The kind of solution the person is looking for."
    )
    is_anonymous: bool = Field(
        default=False,
        description="Publish the problem without attribution.",
    )

    @field_validator(
        "title",
        "description",
        "target_audience",
        "attempted_solutions",
        mode="before",
    )
    @classmethod
    def strip_whitespace(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class ProblemCreate(ProblemBase):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Our clinic loses calls during lunch",
                "description": (
                    "The front desk is unstaffed between 12:30 and 13:30, so roughly "
                    "a fifth of appointment calls go unanswered and patients do not "
                    "call back. The team has no way to see missed requests."
                ),
                "category": "healthcare",
                "target_audience": "Small clinics with 2-10 staff",
                "frequency": "daily",
                "severity": "high",
                "attempted_solutions": "A paper logbook and a shared spreadsheet.",
                "desired_solution": "existing_tool",
                "is_anonymous": True,
            }
        }
    )


class ProblemRead(ProblemBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    status: ProblemStatus


class ProblemSummary(ProblemRead):
    """A problem plus its live community counters."""

    upvote_count: int = 0
    comment_count: int = 0
    has_upvoted: bool = False


class ProblemListResponse(BaseModel):
    items: list[ProblemSummary]
    total: int
    total_submitted: int
    page: int
    skip: int
    limit: int
    total_pages: int


class ErrorResponse(BaseModel):
    detail: str
