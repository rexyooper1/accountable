from collections import Counter, defaultdict
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import clock, db, seed
from app.main import create_app
from app.stages import OPEN_STAGES, STAGES, USUAL_PROBABILITY


def rows(table) -> list[dict]:
    with db.reading() as conn:
        return [dict(row) for row in conn.execute(select(table).order_by(table.c.id)).mappings()]


# Ordinary days, and ones where counting back could go wrong.
@pytest.fixture(params=[(2026, 12, 17), (2027, 1, 1), (2028, 2, 29), (2027, 3, 31)], ids=str)
def seeded(request, fixed_clock):
    fixed_clock.set(*request.param, 9, 0)
    seed.reset()
    return clock.today()


def test_how_much_there_is(seeded):
    activities = rows(db.activities)
    assert len(rows(db.organizations)) == 15
    assert len(rows(db.contacts)) == 40
    assert len(rows(db.deals)) == 30
    assert len([a for a in activities if a["type"] != "stage_change"]) == 80
    assert len({org["industry"] for org in rows(db.organizations)}) >= 6
    assert {contact["status"] for contact in rows(db.contacts)} == {"lead", "qualified", "customer"}
    assert {deal["stage"] for deal in rows(db.deals)} == set(STAGES)
    assert {a["type"] for a in activities} == {"note", "call", "email", "stage_change"}


def test_open_deals_are_due_ahead_with_a_few_late(seeded):
    due = [deal["close_date"] for deal in rows(db.deals) if deal["stage"] in OPEN_STAGES]
    assert 3 <= sum(day < seeded for day in due) <= 4
    assert max(due) < seeded + timedelta(days=240)


def test_closed_deals_are_spread_over_the_last_12_months(seeded):
    closed = [deal for deal in rows(db.deals) if deal["stage"] in ("won", "lost")]
    first_month = date(seeded.year - 1, seeded.month, 1) + timedelta(days=31)
    assert all(first_month.replace(day=1) <= deal["close_date"] <= seeded for deal in closed)
    assert len({(d["close_date"].year, d["close_date"].month) for d in closed if d["stage"] == "won"}) >= 11
    this_month = [d for d in closed if d["stage"] == "won" and d["close_date"] >= seeded.replace(day=1)]
    assert this_month


def test_stage_histories_match_where_each_deal_is_now(seeded):
    history = defaultdict(list)
    for entry in sorted(rows(db.activities), key=lambda a: a["occurred_at"]):
        if entry["type"] == "stage_change":
            history[entry["deal_id"]].append(entry)

    furthest_before_lost = Counter()
    for deal in rows(db.deals):
        stage = "new"
        for entry in history[deal["id"]]:
            before, after = entry["description"].removeprefix("Moved from ").lower().split(" to ")
            assert before == stage
            assert entry["occurred_at"] >= deal["created_at"]
            assert entry["occurred_at"].date() <= seeded
            if after == "lost":
                furthest_before_lost[before] += 1
            stage = after
        assert stage == deal["stage"]
        if stage in ("won", "lost"):
            assert history[deal["id"]][-1]["occurred_at"].date() == deal["close_date"]
            assert deal["probability"] == USUAL_PROBABILITY[stage]
            assert deal["expected_close_date_before_close"] is not None
    assert set(furthest_before_lost) == set(OPEN_STAGES)


def test_the_main_contacts_of_won_deals_are_customers(seeded):
    status = {contact["id"]: contact["status"] for contact in rows(db.contacts)}
    assert {status[d["contact_id"]] for d in rows(db.deals) if d["stage"] == "won"} == {"customer"}


def test_main_contacts_work_at_the_deals_organization(seeded):
    employer = {contact["id"]: contact["organization_id"] for contact in rows(db.contacts)}
    assert all(employer[deal["contact_id"]] == deal["organization_id"] for deal in rows(db.deals))


def test_follow_ups_are_overdue_coming_up_and_done(seeded):
    follow_ups = [a for a in rows(db.activities) if a["follow_up_date"]]
    waiting = [a["follow_up_date"] for a in follow_ups if not a["done"]]
    assert sum(day < seeded for day in waiting) >= 3
    assert sum(seeded <= day <= seeded + timedelta(days=14) for day in waiting) >= 3
    assert sum(a["done"] for a in follow_ups) >= 3


def test_logged_activities_are_in_the_past_and_spread_over_months(seeded):
    logged = [a["occurred_at"].date() for a in rows(db.activities) if a["type"] != "stage_change"]
    assert max(logged) < seeded
    assert min(logged) < seeded - timedelta(days=150)


def test_places_on_the_board_have_no_gaps(seeded):
    places = defaultdict(list)
    for deal in rows(db.deals):
        places[deal["stage"]].append(deal["position"])
    assert all(sorted(column) == list(range(len(column))) for column in places.values())


def test_the_same_day_gives_the_same_data(fixed_clock):
    tables = db.metadata.sorted_tables

    def content():
        seed.reset()
        ignored = {"created_at", "updated_at"}
        return [[{k: v for k, v in row.items() if k not in ignored} for row in rows(t)] for t in tables]

    first = content()
    fixed_clock.set(2026, 12, 17, 23, 59)
    assert content() == first


def test_resetting_removes_everything_else(saved):
    seed.reset()
    extra = saved.organization("Mine")
    seed.reset()
    assert extra not in [org["id"] for org in rows(db.organizations)]
    assert len(rows(db.organizations)) == 15


def count_organizations() -> int:
    with db.reading() as conn:
        return conn.scalar(select(func.count()).select_from(db.organizations))


def test_a_new_database_is_filled_on_first_start():
    assert not db.database_path().exists()
    with TestClient(create_app(), base_url="http://localhost"):
        pass
    assert count_organizations() == 15


def test_an_existing_database_is_left_alone():
    with TestClient(create_app(), base_url="http://localhost") as client:
        for org in client.get("/api/organizations").json():
            client.delete(f"/api/organizations/{org['id']}")
    with TestClient(create_app(), base_url="http://localhost"):
        pass
    assert count_organizations() == 0
