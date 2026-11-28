from fastapi import APIRouter

from app.api.dependencies import ProblemServiceDep
from app.schemas.community import CommunityStats

router = APIRouter(prefix="/community", tags=["community"])


@router.get(
    "/stats",
    response_model=CommunityStats,
    summary="Community statistics",
    description="Totals for the Explore Problems dashboard.",
)
def community_stats(service: ProblemServiceDep) -> CommunityStats:
    return service.community_stats()
