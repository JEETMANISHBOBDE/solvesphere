import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator

from app.schemas.problem import ProblemRead

EMAIL_PATTERN = re.compile(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")


class EmailAddress(BaseModel):
    email: str = Field(min_length=3, max_length=254)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(email):
            raise ValueError("Enter a valid email address.")
        return email


class Credentials(EmailAddress):
    password: SecretStr


class RegisterAccount(Credentials):
    model_config = ConfigDict(str_strip_whitespace=True)
    display_name: str = Field(min_length=2, max_length=60)


class AccountRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email: str
    display_name: str
    email_verified: bool


class VerificationPending(BaseModel):
    email: str
    verification_required: Literal[True] = True


class EmailAction(BaseModel):
    token: str = Field(min_length=43, max_length=43, pattern=r"^[A-Za-z0-9_-]+$")
    password: SecretStr


class EmailStatus(BaseModel):
    available: bool
    verification_required: bool


class LibraryRead(BaseModel):
    problems: list[ProblemRead]
    tools: list[str]
    submissions: list[ProblemRead]


class ResolveSubmission(BaseModel):
    status: Literal["open", "solved"]


class ReportCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    reason: Literal["personal_information", "spam", "harassment", "other"]
    details: str = Field(default="", max_length=500)


class ReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    problem_id: int
    reason: str
    details: str
    created_at: datetime

