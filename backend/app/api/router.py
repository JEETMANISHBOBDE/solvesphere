from fastapi import APIRouter

from app.api.routes import account, comments, community, health, problems, recommendations, reports

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(problems.router)
api_router.include_router(comments.router)
api_router.include_router(community.router)
api_router.include_router(account.router)
api_router.include_router(recommendations.router)
api_router.include_router(reports.router)
