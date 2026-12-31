from fastapi import APIRouter

from app.db import activities, deals
from app.routers.connections import Reading, Writing
from app.schemas import DealIn, DealOut, DeleteImpact, EntryOut, MoveIn
from app.services import deals as rules
from app.services import records, timeline

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=list[DealOut])
def list_all(conn: Reading):
    return records.list_deals(conn)


@router.post("", response_model=DealOut, status_code=201)
def add(form: DealIn, conn: Writing):
    return records.get_deal(conn, rules.create(conn, form))


@router.get("/{id}", response_model=DealOut)
def read(id: int, conn: Reading):
    return records.get_deal(conn, id)


@router.put("/{id}", response_model=DealOut)
def change(id: int, form: DealIn, conn: Writing):
    rules.update(conn, id, form)
    return records.get_deal(conn, id)


@router.post("/{id}/move", response_model=DealOut)
def move(id: int, to: MoveIn, conn: Writing):
    rules.move(conn, id, to)
    return records.get_deal(conn, id)


@router.delete("/{id}", status_code=204)
def delete(id: int, conn: Writing):
    rules.delete(conn, id)


@router.get("/{id}/timeline", response_model=list[EntryOut])
def read_timeline(id: int, conn: Reading):
    records.check_exists(conn, deals, id)
    return timeline.for_deal(conn, id)


@router.get("/{id}/delete-impact", response_model=DeleteImpact)
def delete_impact(id: int, conn: Reading):
    records.check_exists(conn, deals, id)
    return DeleteImpact(activities=records.count(conn, activities, activities.c.deal_id == id))
