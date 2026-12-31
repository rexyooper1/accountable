"""Reading organizations, contacts and deals as the screens show them, and checking links."""

from collections.abc import Mapping
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import Connection, Integer, Select, Table, cast, func, select

from app import clock
from app.db import activities, contacts, deals, organizations, to_cents
from app.errors import InvalidFields, NotFound
from app.stages import OPEN_STAGES, STAGES, is_open, move_text

# Totals are added up in whole cents, so that no stray fractions of a cent creep in.
VALUE_IN_CENTS = cast(func.round(deals.c.value * 100), Integer)

# Whether a deal was ever won or lost from an open stage, and not only created that way.
WAS_OPEN = (
    select(activities.c.id)
    .where(
        activities.c.deal_id == deals.c.id,
        activities.c.type == "stage_change",
        activities.c.description.in_(
            [move_text(before, after) for before in OPEN_STAGES for after in ("won", "lost")]
        ),
    )
    .exists()
    .label("was_open")
)

KINDS = {organizations: "organization", contacts: "contact", deals: "deal", activities: "activity"}


def from_cents(cents: int | None) -> Decimal:
    return Decimal(cents or 0) / 100


def check_exists(conn: Connection, table: Table, id_: int) -> None:
    if conn.scalar(select(table.c.id).where(table.c.id == id_)) is None:
        raise NotFound(KINDS[table])


def check_links(conn: Connection, **links: int | None) -> None:
    """Makes sure a form's `organization_id` and `contact_id` point at records that exist."""
    tables = {"organization_id": organizations, "contact_id": contacts}
    problems = {}
    for field, id_ in links.items():
        if id_ is not None:
            try:
                check_exists(conn, tables[field], id_)
            except NotFound as missing:
                problems[field] = str(missing)
    if problems:
        raise InvalidFields(problems)


def list_organizations(conn: Connection, *where: Any) -> list[dict[str, Any]]:
    people = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("open_deal_count"),
            func.sum(VALUE_IN_CENTS).label("open_cents"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(people.c.contact_count, 0).label("contact_count"),
            func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count"),
            open_deals.c.open_cents,
        )
        .outerjoin(people, people.c.organization_id == organizations.c.id)
        .outerjoin(open_deals, open_deals.c.organization_id == organizations.c.id)
        .where(*where)
        .order_by(func.lower(organizations.c.name), organizations.c.id)
    )
    return [
        dict(row) | {"open_value": from_cents(row["open_cents"])}
        for row in conn.execute(query).mappings()
    ]


def list_contacts(conn: Connection, *where: Any) -> list[dict[str, Any]]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin(organizations)
        .where(*where)
        .order_by(func.lower(contacts.c.name), contacts.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def list_deals(conn: Connection, *where: Any) -> list[dict[str, Any]]:
    """Deals in the order the board shows them."""
    query = (
        select(
            deals,
            WAS_OPEN,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(
            deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
                contacts, deals.c.contact_id == contacts.c.id
            )
        )
        .where(*where)
        .order_by(deals.c.stage, deals.c.position)
    )
    rows = [_with_figures(row) for row in conn.execute(query).mappings()]
    return sorted(rows, key=lambda row: STAGES.index(row["stage"]))


def _with_figures(deal: Mapping[str, Any]) -> dict[str, Any]:
    close_date = deal["close_date"]
    return dict(deal) | {
        "expected_revenue": to_cents(deal["value"] * deal["probability"] / 100),
        "reopened_close_date": None if is_open(deal["stage"]) else reopened_close_date(deal),
        "late": is_open(deal["stage"]) and close_date is not None and close_date < clock.today(),
    }


def reopened_close_date(deal: Mapping[str, Any]) -> date | None:
    """The close date a won or lost deal goes back to: the one it had while it was open, or none
    if it had none. One created as won or lost keeps the date it has."""
    remembered = deal["expected_close_date_before_close"]
    return remembered if remembered or deal["was_open"] else deal["close_date"]


def get_organization(conn: Connection, id_: int) -> dict[str, Any]:
    return _only(list_organizations(conn, organizations.c.id == id_), organizations)


def get_contact(conn: Connection, id_: int) -> dict[str, Any]:
    return _only(list_contacts(conn, contacts.c.id == id_), contacts)


def get_deal(conn: Connection, id_: int) -> dict[str, Any]:
    return _only(list_deals(conn, deals.c.id == id_), deals)


def _only(rows: list[dict[str, Any]], table: Table) -> dict[str, Any]:
    if not rows:
        raise NotFound(KINDS[table])
    return rows[0]


def count(conn: Connection, table: Table, *where: Any) -> int:
    query: Select = select(func.count()).select_from(table).where(*where)
    return conn.execute(query).scalar_one()
