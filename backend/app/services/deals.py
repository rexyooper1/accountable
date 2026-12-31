"""The rules for deals. The form and the board both come through here, so they always agree."""

from collections.abc import Mapping
from datetime import date
from typing import Any

from sqlalchemy import Connection, bindparam, insert, select, update as sql_update

from app import clock
from app.db import activities, contacts, deals
from app.errors import NotFound
from app.schemas import DealIn, MoveIn
from app.services.records import WAS_OPEN, check_links, reopened_close_date
from app.stages import USUAL_PROBABILITY, Stage, is_open, move_text

TOP = 0


def create(conn: Connection, new: DealIn) -> int:
    """Adds a deal at the top of its column and returns its id."""
    check_links(conn, organization_id=new.organization_id, contact_id=new.contact_id)
    now = clock.now()
    values = new.model_dump()
    if new.probability is None:
        values["probability"] = USUAL_PROBABILITY[new.stage]
    if new.close_date is None and not is_open(new.stage):
        values["close_date"] = clock.today()

    values |= {"position": TOP, "created_at": now, "updated_at": now}
    deal_id = conn.execute(insert(deals).values(**values)).inserted_primary_key[0]
    _place(conn, deal_id, new.stage, TOP)
    if new.stage == "won":
        _make_customer(conn, new.contact_id)
    return deal_id


def update(conn: Connection, deal_id: int, form: DealIn) -> None:
    """Saves the form. A deal whose stage changed goes to the top of its new column."""
    check_links(conn, organization_id=form.organization_id, contact_id=form.contact_id)
    before = _get(conn, deal_id)
    # Only what was sent, so that anything left out is up to the rules.
    values = form.model_dump(exclude_unset=True)
    if values.get("probability", 0) is None:
        values["probability"] = USUAL_PROBABILITY[form.stage]

    if form.stage != before["stage"]:
        _change_stage(conn, before, form.stage, TOP, values)
        return

    if values.get("close_date", before["close_date"]) is None and not is_open(form.stage):
        values["close_date"] = clock.today()
    _save(conn, deal_id, values)


def move(conn: Connection, deal_id: int, to: MoveIn) -> None:
    """Drops a card at a place in a column, which may be the column it's already in."""
    before = _get(conn, deal_id)
    if to.stage != before["stage"]:
        _change_stage(conn, before, to.stage, to.index, {})
    else:
        _place(conn, deal_id, to.stage, to.index)


def delete(conn: Connection, deal_id: int) -> None:
    stage = _get(conn, deal_id)["stage"]
    conn.execute(deals.delete().where(deals.c.id == deal_id))
    _renumber(conn, _column(conn, stage))


def log_stage_change(conn: Connection, deal_id: int, before: Stage, after: Stage) -> None:
    now = clock.now()
    conn.execute(
        insert(activities).values(
            type="stage_change",
            description=move_text(before, after),
            occurred_at=now,
            deal_id=deal_id,
            created_at=now,
            updated_at=now,
        )
    )


def _change_stage(
    conn: Connection, before: Mapping[str, Any], stage: Stage, index: int, entered: dict[str, Any]
) -> None:
    """Applies everything a change of stage brings. Values the person entered win."""
    deal_id = before["id"]
    values = (
        {"probability": USUAL_PROBABILITY[stage]}
        | _closing_dates(before, stage)
        | entered
        | {"stage": stage}
    )
    if values["close_date"] is None and not is_open(stage):
        values["close_date"] = clock.today()

    _save(conn, deal_id, values)
    _place(conn, deal_id, stage, index)
    _renumber(conn, _column(conn, before["stage"]))
    log_stage_change(conn, deal_id, before["stage"], stage)
    if stage == "won":
        _make_customer(conn, values.get("contact_id", before["contact_id"]))


def _closing_dates(before: Mapping[str, Any], stage: Stage) -> dict[str, date | None]:
    """The close date, and the expected one to remember, after a change of stage."""
    close_date = before["close_date"]
    remembered = before["expected_close_date_before_close"]
    if not is_open(stage):
        remembered = close_date if is_open(before["stage"]) else remembered
        close_date = clock.today()
    elif not is_open(before["stage"]):
        close_date, remembered = reopened_close_date(before), None
    return {"close_date": close_date, "expected_close_date_before_close": remembered}


def _get(conn: Connection, deal_id: int) -> Mapping[str, Any]:
    query = select(deals, WAS_OPEN).where(deals.c.id == deal_id)
    deal = conn.execute(query).mappings().one_or_none()
    if deal is None:
        raise NotFound("deal")
    return deal


def _save(conn: Connection, deal_id: int, values: dict[str, Any]) -> None:
    values = values | {"updated_at": clock.now()}
    conn.execute(sql_update(deals).where(deals.c.id == deal_id).values(**values))


def _make_customer(conn: Connection, contact_id: int | None) -> None:
    conn.execute(
        sql_update(contacts)
        .where(contacts.c.id == contact_id, contacts.c.status != "customer")
        .values(status="customer", updated_at=clock.now())
    )


# Places on the board: every column is numbered 0, 1, 2... from the top, with no gaps.


def _column(conn: Connection, stage: Stage) -> list[tuple[int, int]]:
    """The (id, position) of each deal in a column, from the top."""
    query = select(deals.c.id, deals.c.position).where(deals.c.stage == stage)
    return [tuple(row) for row in conn.execute(query.order_by(deals.c.position, deals.c.id))]


def _place(conn: Connection, deal_id: int, stage: Stage, index: int) -> None:
    """Puts a deal at a place in its column. A place past the end means last."""
    column = _column(conn, stage)
    others = [entry for entry in column if entry[0] != deal_id]
    itself = [entry for entry in column if entry[0] == deal_id]
    _renumber(conn, others[:index] + itself + others[index:])


def _renumber(conn: Connection, column: list[tuple[int, int]]) -> None:
    changes = [
        {"deal": id_, "place": place}
        for place, (id_, position) in enumerate(column)
        if position != place
    ]
    if changes:
        conn.execute(
            sql_update(deals)
            .where(deals.c.id == bindparam("deal"))
            .values(position=bindparam("place")),
            changes,
        )
