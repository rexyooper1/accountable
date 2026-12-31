"""Timelines: what has happened, newest first."""

from typing import Any

from sqlalchemy import Connection, Select, or_, select

from app.db import activities, contacts, deals


def entries() -> Select:
    """Every activity, with the name of the contact or deal it was logged on."""
    return select(
        activities,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
    ).select_from(
        activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
            deals, activities.c.deal_id == deals.c.id
        )
    )


def newest_first(query: Select) -> Select:
    return query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())


def for_deal(conn: Connection, deal_id: int) -> list[dict[str, Any]]:
    return _read(conn, entries().where(activities.c.deal_id == deal_id))


def for_contact(conn: Connection, contact_id: int) -> list[dict[str, Any]]:
    """Their own activities, and those of every deal where they're the main contact now."""
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return _read(
        conn,
        entries().where(
            or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals))
        ),
    )


def for_organization(conn: Connection, organization_id: int) -> list[dict[str, Any]]:
    """The activities logged on its contacts and on its deals, whoever leads them."""
    its_contacts = contacts.c.organization_id == organization_id
    its_deals = deals.c.organization_id == organization_id
    return _read(conn, entries().where(or_(its_contacts, its_deals)))


def _read(conn: Connection, query: Select) -> list[dict[str, Any]]:
    return [dict(row) for row in conn.execute(newest_first(query)).mappings()]
