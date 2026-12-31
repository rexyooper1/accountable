from datetime import date

import pytest
from sqlalchemy import select

from app import db
from app.schemas import DealIn, MoveIn
from app.services import deals as deal_rules

TODAY = date(2026, 12, 17)
EXPECTED = date(2027, 3, 1)
USUAL = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}


@pytest.fixture(params=["form", "board"])
def change_stage(request, conn, fetch):
    """Changes a deal's stage. Every test using this runs through the form's path and the board's."""

    def through_form(deal_id: int, stage: str) -> None:
        deal = fetch(db.deals, deal_id)
        kept = {key: deal[key] for key in ("name", "value", "organization_id", "contact_id")}
        deal_rules.update(conn, deal_id, DealIn(**kept, stage=stage))

    def through_board(deal_id: int, stage: str) -> None:
        deal_rules.move(conn, deal_id, MoveIn(stage=stage, index=0))

    return through_form if request.param == "form" else through_board


@pytest.fixture
def edit(conn, fetch):
    """Saves the form with the given fields changed and the rest as they are."""

    def save(deal_id: int, **changes) -> None:
        deal = fetch(db.deals, deal_id)
        fields = ("name", "stage", "value", "organization_id", "contact_id", "probability", "close_date")
        deal_rules.update(conn, deal_id, DealIn(**{key: deal[key] for key in fields} | changes))

    return save


def entries(conn, deal_id: int) -> list[str]:
    a = db.activities.c
    query = select(a.description).where(a.deal_id == deal_id, a.type == "stage_change").order_by(a.id)
    return list(conn.execute(query).scalars())


def column(conn, stage: str) -> list[str]:
    """The names in a column from top to bottom, checking that places have no gaps."""
    rows = conn.execute(
        select(db.deals.c.name, db.deals.c.position)
        .where(db.deals.c.stage == stage)
        .order_by(db.deals.c.position)
    ).all()
    assert [row.position for row in rows] == list(range(len(rows)))
    return [row.name for row in rows]


# Probability


@pytest.mark.parametrize("stage", USUAL)
def test_a_new_deal_takes_its_stages_usual_probability(make, fetch, stage):
    assert fetch(db.deals, make.deal(stage=stage))["probability"] == USUAL[stage]


def test_a_new_deal_can_have_its_own_probability(make, fetch):
    assert fetch(db.deals, make.deal(probability=0))["probability"] == 0


@pytest.mark.parametrize("stage", [stage for stage in USUAL if stage != "new"])
def test_a_moved_deal_takes_the_new_stages_usual_probability(make, fetch, change_stage, stage):
    deal = make.deal(probability=33)
    change_stage(deal, stage)
    assert fetch(db.deals, deal)["probability"] == USUAL[stage]


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(conn, make, fetch, edit):
    deal = make.deal()
    edit(deal, probability=33)
    edit(deal, name="Renamed")
    deal_rules.move(conn, deal, MoveIn(stage="new", index=0))
    assert fetch(db.deals, deal)["probability"] == 33


def test_the_form_can_set_a_probability_along_with_the_stage(make, fetch, edit):
    deal = make.deal()
    edit(deal, stage="proposal", probability=60)
    assert fetch(db.deals, deal)["probability"] == 60


# Close dates


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_a_deal_makes_today_its_close_date(make, fetch, change_stage, stage):
    deal = make.deal(close_date=EXPECTED)
    change_stage(deal, stage)
    row = fetch(db.deals, deal)
    assert row["close_date"] == TODAY
    assert row["expected_close_date_before_close"] == EXPECTED


def test_moving_between_won_and_lost_sets_today_but_remembers_the_expected_date(
    make, fetch, change_stage, fixed_clock
):
    deal = make.deal(close_date=EXPECTED)
    change_stage(deal, "won")
    fixed_clock.set(2026, 12, 20, 9, 0)
    change_stage(deal, "lost")
    row = fetch(db.deals, deal)
    assert row["close_date"] == date(2026, 12, 20)
    assert row["expected_close_date_before_close"] == EXPECTED


def test_reopening_brings_back_the_expected_date(make, fetch, change_stage):
    deal = make.deal(close_date=EXPECTED)
    change_stage(deal, "won")
    change_stage(deal, "negotiation")
    row = fetch(db.deals, deal)
    assert row["close_date"] == EXPECTED
    assert row["expected_close_date_before_close"] is None
    assert row["probability"] == 75


def test_reopening_a_deal_created_as_won_leaves_its_date_alone(make, fetch, change_stage):
    deal = make.deal(stage="won", close_date=date(2026, 11, 3))
    change_stage(deal, "proposal")
    assert fetch(db.deals, deal)["close_date"] == date(2026, 11, 3)


@pytest.mark.parametrize("closed", [["won"], ["lost"], ["won", "lost"]])
def test_reopening_a_deal_that_had_no_close_date_leaves_it_with_none(make, fetch, change_stage, closed):
    deal = make.deal(close_date=None)
    for stage in closed:
        change_stage(deal, stage)
    change_stage(deal, "proposal")
    assert fetch(db.deals, deal)["close_date"] is None


def test_a_closed_deal_says_what_its_close_date_would_be_if_reopened(client, saved):
    def after(*stages, **fields):
        deal = saved.deal(**fields)
        for stage in stages:
            client.post(f"/api/deals/{deal}/move", json={"stage": stage, "index": 0})
        return client.get(f"/api/deals/{deal}").json()["reopened_close_date"]

    assert after("won", close_date=EXPECTED) == EXPECTED.isoformat()
    assert after("won", "lost") is None
    assert after(stage="won", close_date=date(2026, 11, 3)) == "2026-11-03"
    assert after(close_date=EXPECTED) is None  # It's open already.


def test_moving_between_open_stages_leaves_the_close_date_alone(make, fetch, change_stage):
    deal = make.deal(close_date=EXPECTED)
    change_stage(deal, "proposal")
    assert fetch(db.deals, deal)["close_date"] == EXPECTED


def test_an_actual_close_date_can_still_be_edited(make, fetch, edit):
    deal = make.deal(stage="won")
    edit(deal, close_date=date(2026, 12, 1))
    assert fetch(db.deals, deal)["close_date"] == date(2026, 12, 1)


def test_the_form_can_set_a_close_date_along_with_the_stage(make, fetch, edit):
    deal = make.deal(close_date=EXPECTED)
    edit(deal, stage="won", close_date=date(2026, 12, 14))
    row = fetch(db.deals, deal)
    assert row["close_date"] == date(2026, 12, 14)
    assert row["expected_close_date_before_close"] == EXPECTED


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_a_closed_deal_always_has_a_close_date(make, fetch, edit, stage):
    deal = make.deal(stage=stage)
    assert fetch(db.deals, deal)["close_date"] == TODAY
    edit(deal, close_date=None)
    assert fetch(db.deals, deal)["close_date"] == TODAY


def test_an_open_deal_needs_no_close_date(make, fetch, edit):
    deal = make.deal(close_date=EXPECTED)
    edit(deal, close_date=None)
    assert fetch(db.deals, deal)["close_date"] is None


# Winning


def test_winning_makes_the_main_contact_a_customer(make, fetch, change_stage):
    contact, bystander = make.contact(), make.contact("Joel Haddad")
    deal = make.deal(contact_id=contact)
    change_stage(deal, "won")
    assert fetch(db.contacts, contact)["status"] == "customer"
    assert fetch(db.contacts, bystander)["status"] == "lead"


def test_losing_leaves_the_main_contacts_status_alone(make, fetch, change_stage):
    contact = make.contact(status="qualified")
    change_stage(make.deal(contact_id=contact), "lost")
    assert fetch(db.contacts, contact)["status"] == "qualified"


def test_reopening_leaves_the_main_contact_a_customer(make, fetch, change_stage):
    contact = make.contact()
    deal = make.deal(contact_id=contact)
    change_stage(deal, "won")
    change_stage(deal, "new")
    assert fetch(db.contacts, contact)["status"] == "customer"


def test_a_deal_with_no_contact_can_be_won(make, fetch, change_stage):
    deal = make.deal()
    change_stage(deal, "won")
    assert fetch(db.deals, deal)["stage"] == "won"


def test_a_deal_created_as_won_makes_its_contact_a_customer(make, fetch):
    contact = make.contact()
    make.deal(stage="won", contact_id=contact)
    assert fetch(db.contacts, contact)["status"] == "customer"


# Stage-change entries


def test_each_stage_change_is_logged(conn, make, change_stage):
    deal = make.deal()
    change_stage(deal, "proposal")
    change_stage(deal, "won")
    assert entries(conn, deal) == ["Moved from New to Proposal", "Moved from Proposal to Won"]


def test_nothing_is_logged_when_the_stage_stays_the_same(conn, make, edit):
    deal = make.deal()
    edit(deal, name="Renamed")
    deal_rules.move(conn, deal, MoveIn(stage="new", index=0))
    assert entries(conn, deal) == []


def test_a_failed_stage_change_leaves_nothing_half_done(monkeypatch):
    with db.writing() as conn:
        db.metadata.create_all(conn)
        org = conn.execute(
            db.organizations.insert().values(name="N", created_at=TODAY, updated_at=TODAY)
        ).inserted_primary_key[0]
        fields = {"value": 1, "organization_id": org}
        deal = deal_rules.create(conn, DealIn(name="A", stage="new", **fields))
        deal_rules.create(conn, DealIn(name="B", stage="won", **fields))

    def fail(*args) -> None:
        raise RuntimeError("disk full")

    monkeypatch.setattr(deal_rules, "log_stage_change", fail)
    with pytest.raises(RuntimeError), db.writing() as conn:
        deal_rules.move(conn, deal, MoveIn(stage="won", index=0))

    with db.reading() as conn:
        assert column(conn, "new") == ["A"]
        assert column(conn, "won") == ["B"]


# Places on the board


@pytest.fixture
def board(make):
    """New holds A, B, C, D from the top. Proposal holds X, Y."""
    org = make.organization()
    ids = {}
    for stage, names in (("new", "DCBA"), ("proposal", "YX")):
        for name in names:
            ids[name] = make.deal(name, stage=stage, organization_id=org)
    return ids


def test_a_new_deal_goes_at_the_top_of_its_column(conn, board):
    assert column(conn, "new") == ["A", "B", "C", "D"]


@pytest.mark.parametrize(
    ("name", "index", "result"),
    [
        ("A", 2, "BCAD"),
        ("A", 3, "BCDA"),
        ("D", 0, "DABC"),
        ("C", 1, "ACBD"),
        ("B", 1, "ABCD"),
        ("A", 99, "BCDA"),
    ],
)
def test_moving_within_a_column(conn, board, name, index, result):
    deal_rules.move(conn, board[name], MoveIn(stage="new", index=index))
    assert column(conn, "new") == list(result)


@pytest.mark.parametrize(("index", "result"), [(0, "BXY"), (1, "XBY"), (2, "XYB"), (99, "XYB")])
def test_moving_across_columns(conn, board, index, result):
    deal_rules.move(conn, board["B"], MoveIn(stage="proposal", index=index))
    assert column(conn, "new") == ["A", "C", "D"]
    assert column(conn, "proposal") == list(result)


def test_moving_into_an_empty_column(conn, board):
    deal_rules.move(conn, board["B"], MoveIn(stage="lost", index=0))
    assert column(conn, "lost") == ["B"]


def test_a_stage_changed_in_the_form_puts_the_deal_at_the_top(conn, board, edit):
    edit(board["C"], stage="proposal")
    assert column(conn, "new") == ["A", "B", "D"]
    assert column(conn, "proposal") == ["C", "X", "Y"]


def test_editing_a_deal_keeps_its_place(conn, board, edit):
    edit(board["C"], value=5)
    assert column(conn, "new") == ["A", "B", "C", "D"]


def test_deleting_a_deal_closes_the_gap(conn, board):
    deal_rules.delete(conn, board["B"])
    assert column(conn, "new") == ["A", "C", "D"]
