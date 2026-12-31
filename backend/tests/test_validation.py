from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from app.schemas import ActivityIn, ContactIn, DealIn, MoveIn, OrganizationIn, field_messages

DEAL = {"name": "New website", "stage": "new", "value": 100, "organization_id": 1}
ACTIVITY = {"type": "note", "description": "Spoke", "occurred_at": "2026-12-17T09:00", "deal_id": 1}


def messages(model, **values) -> dict[str, str]:
    with pytest.raises(ValidationError) as caught:
        model(**values)
    return field_messages(caught.value.errors())


@pytest.mark.parametrize("name", [None, "", "   "])
def test_a_name_is_required(name):
    assert messages(OrganizationIn, name=name) == {"name": "Enter a name"}
    assert messages(ContactIn, name=name) == {"name": "Enter a name"}
    assert messages(DealIn, **DEAL | {"name": name}) == {"name": "Enter a name"}


@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("stage", "Choose a stage"),
        ("value", "Enter a value of zero or more"),
        ("organization_id", "Choose an organization"),
    ],
)
def test_a_deals_required_fields(field, message):
    without = {key: value for key, value in DEAL.items() if key != field}
    assert messages(DealIn, **without) == {field: message}
    assert messages(DealIn, **DEAL | {field: None}) == {field: message}


@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("type", "Choose a type"),
        ("description", "Enter a description"),
        ("occurred_at", "Enter a date and time"),
    ],
)
def test_an_activitys_required_fields(field, message):
    without = {key: value for key, value in ACTIVITY.items() if key != field}
    assert messages(ActivityIn, **without) == {field: message}


def test_several_problems_are_all_reported():
    assert messages(DealIn, stage="new") == {
        "name": "Enter a name",
        "value": "Enter a value of zero or more",
        "organization_id": "Choose an organization",
    }


@pytest.mark.parametrize("email", ["ana", "ana@", "@example.com", "ana@example", "a b@example.com"])
def test_an_email_must_look_like_one(email):
    assert messages(ContactIn, name="Ana", email=email) == {
        "email": "Enter an email address like name@example.com"
    }


def test_an_email_is_optional():
    assert ContactIn(name="Ana", email=" ").email is None
    assert ContactIn(name="Ana", email=" ana@example.com ").email == "ana@example.com"


def test_a_new_contact_is_a_lead_unless_told_otherwise():
    assert ContactIn(name="Ana").status == "lead"
    assert ContactIn(name="Ana", status="customer").status == "customer"


@pytest.mark.parametrize("value", [-1, -0.01, "lots", float("nan"), float("inf")])
def test_a_value_is_zero_or_more(value):
    assert messages(DealIn, **DEAL | {"value": value}) == {"value": "Enter a value of zero or more"}


def test_a_value_can_be_zero_or_have_cents():
    assert DealIn(**DEAL | {"value": 0}).value == 0
    assert str(DealIn(**DEAL | {"value": 1234.56}).value) == "1234.56"


@pytest.mark.parametrize("probability", [-1, 101, 12.5])
def test_a_probability_is_a_whole_number_from_0_to_100(probability):
    assert messages(DealIn, **DEAL | {"probability": probability}) == {
        "probability": "Enter a whole number from 0 to 100"
    }


def test_blank_optional_text_is_stored_as_nothing():
    assert OrganizationIn(name=" Northwind ", website="", notes="  ").model_dump() == {
        "name": "Northwind",
        "website": None,
        "industry": None,
        "notes": None,
    }


def test_a_stage_change_cannot_be_logged_by_hand():
    assert messages(ActivityIn, **ACTIVITY | {"type": "stage_change"}) == {"type": "Choose a type"}


def test_a_time_with_a_zone_becomes_local_time():
    sent = datetime(2026, 12, 17, 9, 0, tzinfo=timezone(timedelta(hours=5)))
    stored = ActivityIn(**ACTIVITY | {"occurred_at": sent}).occurred_at
    assert stored == sent.astimezone().replace(tzinfo=None)
    assert stored.tzinfo is None


def test_a_place_on_the_board_cannot_be_negative():
    assert "index" in messages(MoveIn, stage="new", index=-1)


@pytest.mark.parametrize("year, accepted", [("0027", False), ("1899", False), ("1900", True), ("2027", True)])
def test_a_year_typed_with_two_digits_is_refused(client, saved, year, accepted):
    status = 201 if accepted else 422
    deal = {"name": "Website", "stage": "new", "value": 1, "organization_id": saved.organization()}
    added = client.post("/api/deals", json=deal | {"close_date": f"{year}-03-15"})
    assert added.status_code == status

    activity = {"type": "note", "description": "Hello", "contact_id": saved.contact()}
    for dates in (
        {"occurred_at": f"{year}-03-15T09:00"},
        {"occurred_at": "2026-12-15T09:00", "follow_up_date": f"{year}-03-15"},
    ):
        assert client.post("/api/activities", json=activity | dates).status_code == status
