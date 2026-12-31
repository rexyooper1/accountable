from fastapi import APIRouter
from sqlalchemy import insert, update

from app import clock
from app.db import activities, contacts, deals
from app.routers.connections import Reading, Writing
from app.schemas import ContactIn, ContactOut, ContactPage, ContactStatus, DeleteImpact, EntryOut
from app.services import records, timeline

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactOut])
def list_all(conn: Reading, status: ContactStatus | None = None):
    where = [] if status is None else [contacts.c.status == status]
    return records.list_contacts(conn, *where)


@router.post("", response_model=ContactOut, status_code=201)
def add(form: ContactIn, conn: Writing):
    records.check_links(conn, organization_id=form.organization_id)
    now = clock.now()
    values = form.model_dump() | {"created_at": now, "updated_at": now}
    added = conn.execute(insert(contacts).values(**values))
    return records.get_contact(conn, added.inserted_primary_key[0])


@router.get("/{id}", response_model=ContactPage)
def read(id: int, conn: Reading):
    return records.get_contact(conn, id) | {
        "deals": records.list_deals(conn, deals.c.contact_id == id)
    }


@router.put("/{id}", response_model=ContactOut)
def change(id: int, form: ContactIn, conn: Writing):
    records.check_exists(conn, contacts, id)
    records.check_links(conn, organization_id=form.organization_id)
    values = form.model_dump() | {"updated_at": clock.now()}
    conn.execute(update(contacts).where(contacts.c.id == id).values(**values))
    return records.get_contact(conn, id)


@router.delete("/{id}", status_code=204)
def delete(id: int, conn: Writing):
    records.check_exists(conn, contacts, id)
    conn.execute(contacts.delete().where(contacts.c.id == id))


@router.get("/{id}/timeline", response_model=list[EntryOut])
def read_timeline(id: int, conn: Reading):
    records.check_exists(conn, contacts, id)
    return timeline.for_contact(conn, id)


@router.get("/{id}/delete-impact", response_model=DeleteImpact)
def delete_impact(id: int, conn: Reading):
    records.check_exists(conn, contacts, id)
    return DeleteImpact(
        deals=records.count(conn, deals, deals.c.contact_id == id),
        activities=records.count(conn, activities, activities.c.contact_id == id),
    )
