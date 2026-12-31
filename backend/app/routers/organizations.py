from fastapi import APIRouter
from sqlalchemy import insert, update

from app import clock
from app.db import contacts, deals, organizations
from app.routers.connections import Reading, Writing
from app.schemas import DeleteImpact, EntryOut, OrganizationIn, OrganizationOut, OrganizationPage
from app.services import records, timeline

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationOut])
def list_all(conn: Reading):
    return records.list_organizations(conn)


@router.post("", response_model=OrganizationOut, status_code=201)
def add(form: OrganizationIn, conn: Writing):
    now = clock.now()
    values = form.model_dump() | {"created_at": now, "updated_at": now}
    added = conn.execute(insert(organizations).values(**values))
    return records.get_organization(conn, added.inserted_primary_key[0])


@router.get("/{id}", response_model=OrganizationPage)
def read(id: int, conn: Reading):
    return records.get_organization(conn, id) | {
        "contacts": records.list_contacts(conn, contacts.c.organization_id == id),
        "deals": records.list_deals(conn, deals.c.organization_id == id),
    }


@router.put("/{id}", response_model=OrganizationOut)
def change(id: int, form: OrganizationIn, conn: Writing):
    values = form.model_dump() | {"updated_at": clock.now()}
    conn.execute(update(organizations).where(organizations.c.id == id).values(**values))
    return records.get_organization(conn, id)


@router.delete("/{id}", status_code=204)
def delete(id: int, conn: Writing):
    records.check_exists(conn, organizations, id)
    conn.execute(organizations.delete().where(organizations.c.id == id))


@router.get("/{id}/timeline", response_model=list[EntryOut])
def read_timeline(id: int, conn: Reading):
    records.check_exists(conn, organizations, id)
    return timeline.for_organization(conn, id)


@router.get("/{id}/delete-impact", response_model=DeleteImpact)
def delete_impact(id: int, conn: Reading):
    records.check_exists(conn, organizations, id)
    return DeleteImpact(
        contacts=records.count(conn, contacts, contacts.c.organization_id == id),
        deals=records.count(conn, deals, deals.c.organization_id == id),
    )
