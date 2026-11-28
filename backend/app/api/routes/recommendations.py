from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from app.api.routes.account import AccountDep, DatabaseDep
from app.core.config import get_settings
from app.services.account_service import reserve_request, validate_origin
from app.services.recommendation_service import (
    Recommendations,
    RecommendationUnavailable,
    recommend,
)

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


class RecommendationRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    description: str = Field(min_length=24, max_length=1600)


@router.get("/status")
def status() -> dict[str, bool]:
    return {"available": get_settings().openai_api_key is not None}


@router.post("", response_model=Recommendations)
def get_recommendations(
    payload: RecommendationRequest, request: Request, account: AccountDep, db: DatabaseDep
) -> Recommendations:
    validate_origin(request)
    settings = get_settings()
    if settings.openai_api_key is None:
        raise HTTPException(503, "AI recommendations aren’t configured. The tool directory is available.")
    reserve_request(db, f"recommendations:{account.id}", limit=8, seconds=86400)
    reserve_request(db, "recommendations:global", limit=settings.openai_daily_limit, seconds=86400)
    try:
        return recommend(settings, payload.description)
    except RecommendationUnavailable:
        raise HTTPException(502, "AI recommendations couldn’t load. Try again or browse the directory.") from None

