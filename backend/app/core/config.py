from email.errors import HeaderParseError
from email.headerregistry import Address
from functools import lru_cache
from os import getenv
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import AliasChoices, Field, SecretStr, ValidationError, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


def _default_environment() -> str:
    return getenv("VERCEL_ENV", "development")


def _production_origin() -> str:
    host = getenv("VERCEL_PROJECT_PRODUCTION_URL")
    return f"https://{host}" if host else "http://localhost:3000"


def _default_cors_origins() -> str:
    if _default_environment() in {"development", "test"}:
        return "http://localhost:3000,http://127.0.0.1:3000"
    hosts = dict.fromkeys(
        filter(None, (getenv("VERCEL_PROJECT_PRODUCTION_URL"), getenv("VERCEL_URL"), getenv("VERCEL_BRANCH_URL")))
    )
    return ",".join(f"https://{host}" for host in hosts)



class Settings(BaseSettings):
    """Application settings, loaded from environment variables or backend/.env."""

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        populate_by_name=True,
    )

    app_name: str = "SolveSphere API"
    app_version: str = "0.1.0"
    environment: str = Field(default_factory=_default_environment)

    # Required: never commit real credentials. See .env.example.
    database_url: str = Field(validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL"), min_length=1)

    cors_origins: str = Field(default_factory=_default_cors_origins)
    auto_create_tables: bool = Field(default_factory=lambda: not getenv("VERCEL_ENV") in {"production", "preview"})

    # Optional: enables PATCH /api/problems/{id}/status when set.
    admin_api_key: str | None = None
    auth_cookie_secure: bool | None = None
    auth_require_verified_email: bool = False
    frontend_origin: str = Field(default_factory=_production_origin)
    smtp_host: str = ""
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_mode: Literal["starttls", "implicit", "none"] = "starttls"
    smtp_username: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_from: str = ""

    openai_api_key: SecretStr | None = None
    openai_model: str = "gpt-4.1-mini"
    openai_daily_limit: int = Field(default=200, ge=1)

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, value: str) -> str:
        scheme, separator, rest = value.partition("://")
        if separator and scheme in {"postgres", "postgresql"}:
            return f"postgresql+psycopg://{rest}"
        return value

    @field_validator("openai_api_key")
    @classmethod
    def normalize_openai_key(cls, value: SecretStr | None) -> SecretStr | None:
        key = value.get_secret_value().strip() if value else ""
        return SecretStr(key) if key else None

    @model_validator(mode="after")
    def validate_email_delivery(self) -> "Settings":
        if not self.smtp_host:
            if self.auth_require_verified_email:
                raise ValueError("Configure SMTP before requiring email verification.")
            return self

        origin = urlsplit(self.frontend_origin)
        local = self.environment in {"development", "test"}
        loopback = {"localhost", "127.0.0.1", "::1"}
        valid_scheme = origin.scheme == "https" or (
            origin.scheme == "http" and local and origin.hostname in loopback
        )
        if (
            not valid_scheme or not origin.hostname or origin.username is not None
            or origin.path not in {"", "/"} or origin.query or origin.fragment
        ):
            raise ValueError("FRONTEND_ORIGIN must be the website origin, using HTTPS outside local development.")
        if self.smtp_mode == "none" and not (local and self.smtp_host in loopback):
            raise ValueError("Plain SMTP is supported only with a local development mail service.")
        if bool(self.smtp_username) != bool(self.smtp_password.get_secret_value()):
            raise ValueError("Set both SMTP_USERNAME and SMTP_PASSWORD for authenticated SMTP.")
        try:
            address = Address(addr_spec=self.smtp_from)
            if not address.domain:
                raise ValueError
        except (ValueError, HeaderParseError, IndexError):
            raise ValueError("SMTP_FROM must be a single sender email address.") from None
        return self

    @property
    def email_available(self) -> bool:
        return bool(self.smtp_host and self.smtp_from)

    @property
    def secure_session_cookie(self) -> bool:
        if self.auth_cookie_secure is not None:
            return self.auth_cookie_secure
        return self.environment not in {"development", "test"}

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as exc:
        messages = "; ".join(
            error["msg"] for error in exc.errors(include_input=False, include_context=False, include_url=False)
        )
        raise RuntimeError(f"Invalid application settings. {messages}") from None
