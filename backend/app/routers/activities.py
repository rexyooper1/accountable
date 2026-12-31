from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, insert, update

from app import clock
from app.db import activities, contacts, deals
from app.errors import NotFound, RuleBroken
from app.routers.connections import Writing
from app.schemas import ActivityIn, ActivityUpdate, DoneIn, EntryOut
from app.services import records, timeline

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=EntryOut, status_code=201)
def log(form: ActivityIn, conn: Writing):
    if (form.contact_id is None) == (form.deal_id is None):
        raise RuleBroken("Choose one contact or one deal")
    if form.contact_id is not None:
        records.check_exists(conn, contacts, form.contact_id)
    else:
        records.check_exists(conn, deals, form.deal_id)
    now = clock.now()
    values = form.model_dump() | {"created_at": now, "updated_at": now}
    return _get(conn, conn.execute(insert(activities).values(**values)).inserted_primary_key[0])


@router.put("/{id}", response_model=EntryOut)
def change(id: int, form: ActivityUpdate, conn: Writing):
    before = _get_editable(conn, id)
    values = form.model_dump()
    # A new date is a new follow-up, still to be done.
    if form.follow_up_date != before["follow_up_date"]:
        values["done"] = False
    return _save(conn, id, values)


@router.patch("/{id}/done", response_model=EntryOut)
def mark_done(id: int, form: DoneIn, conn: Writing):
    if _get_editable(conn, id)["follow_up_date"] is None:
        raise RuleBroken("This activity has no follow-up")
    return _save(conn, id, {"done": form.done})


@router.delete("/{id}", status_code=204)
def delete(id: int, conn: Writing):
    _get_editable(conn, id)
    conn.execute(activities.delete().where(activities.c.id == id))


def _get(conn: Connection, id: int) -> dict[str, Any]:
    entry = conn.execute(timeline.entries().where(activities.c.id == id)).mappings().one_or_none()
    if entry is None:
        raise NotFound("activity")
    return dict(entry)


def _get_editable(conn: Connection, id: int) -> dict[str, Any]:
    entry = _get(conn, id)
    if entry["type"] == "stage_change":
        raise RuleBroken("Stage changes can't be edited or deleted")
    return entry


def _save(conn: Connection, id: int, values: dict[str, Any]) -> dict[str, Any]:
    values = values | {"updated_at": clock.now()}
    conn.execute(update(activities).where(activities.c.id == id).values(**values))
    return _get(conn, id)
