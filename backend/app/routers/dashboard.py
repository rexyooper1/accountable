from fastapi import APIRouter

from app.routers.connections import Reading
from app.schemas import DashboardOut
from app.services import dashboard

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardOut)
def read(conn: Reading):
    return dashboard.figures(conn)
