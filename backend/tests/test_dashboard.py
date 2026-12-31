from datetime import date, datetime, timedelta

import pytest

TODAY = date(2026, 12, 17)


@pytest.fixture
def dashboard(client):
    return lambda: client.get("/api/dashboard").json()


def test_with_no_data_every_figure_is_zero(dashboard):
    figures = dashboard()
    assert figures["today"] == "2026-12-17"
    assert figures["summary"] == {
        "won_this_month": 0,
        "won_last_month": 0,
        "open_count": 0,
        "open_value": 0,
        "expected_revenue": 0,
        "win_rate": None,
        "overdue_follow_ups": 0,
    }
    assert [month["month"] for month in figures["months"]] == [f"2026-{n:02}" for n in range(1, 13)]
    assert all((m["revenue"], m["won"], m["lost"]) == (0, 0, 0) for m in figures["months"])
    assert [stage["stage"] for stage in figures["stages"]] == ["new", "qualified", "proposal", "negotiation"]
    assert all(step["value"] == 0 for step in figures["funnel"])
    assert figures["recent_activity"] == figures["follow_ups"] == []


def test_won_and_lost_deals_are_grouped_by_the_month_they_closed(dashboard, saved):
    for stage, value, close_date in [
        ("won", 100.10, "2026-12-01"),
        ("won", 200.20, "2026-12-31"),
        ("won", 50, "2026-11-30"),
        ("won", 7, "2026-01-01"),
        ("won", 9999, "2025-12-31"),  # Just outside the 12 months.
        ("lost", 9999, "2026-11-15"),
        ("new", 9999, "2026-12-15"),
    ]:
        saved.deal(stage=stage, value=value, close_date=close_date)

    figures = dashboard()

    months = {m["month"]: (m["revenue"], m["won"], m["lost"]) for m in figures["months"]}
    assert months["2026-12"] == (300.30, 2, 0)
    assert months["2026-11"] == (50, 1, 1)
    assert months["2026-01"] == (7, 1, 0)
    assert months["2026-06"] == (0, 0, 0)
    assert figures["summary"]["won_this_month"] == 300.30
    assert figures["summary"]["won_last_month"] == 50
    assert figures["summary"]["win_rate"] == 80  # 4 won, 1 lost.


def test_the_twelve_months_cross_the_new_year(dashboard, saved, fixed_clock):
    fixed_clock.set(2027, 2, 3, 9, 0)
    saved.deal(stage="won", value=5, close_date="2027-01-31")
    figures = dashboard()
    assert figures["months"][0]["month"] == "2026-03"
    assert figures["months"][-1]["month"] == "2027-02"
    assert figures["summary"]["won_last_month"] == 5


def test_the_open_pipeline_by_stage(dashboard, saved):
    saved.deal(value=100)
    saved.deal(value=10.10, probability=25)
    saved.deal(value=300, stage="negotiation")
    saved.deal(value=9999, stage="won")
    saved.deal(value=9999, stage="lost")

    figures = dashboard()

    stages = {s["stage"]: (s["count"], s["value"], s["expected_revenue"]) for s in figures["stages"]}
    assert stages == {
        "new": (2, 110.10, 12.53),
        "qualified": (0, 0, 0),
        "proposal": (0, 0, 0),
        "negotiation": (1, 300, 225),
    }
    summary = figures["summary"]
    assert (summary["open_count"], summary["open_value"], summary["expected_revenue"]) == (3, 410.10, 237.53)


def test_the_funnel_counts_each_deal_up_to_its_furthest_stage(client, dashboard, saved):
    def path(value: int, first: str, *then: str) -> None:
        deal = saved.deal(value=value, stage=first)
        for stage in then:
            client.post(f"/api/deals/{deal}/move", json={"stage": stage, "index": 0})

    path(1, "new")
    path(10, "proposal")  # Created straight into Proposal, so it counts at New and Qualified too.
    path(100, "new", "negotiation", "lost")
    path(1000, "new", "won")
    path(10_000, "new", "proposal", "qualified")  # Moved back, but it did reach Proposal.
    path(100_000, "lost")  # Reached nothing beyond New.
    path(1_000_000, "won", "new")  # Reopened, but it did reach Won.

    steps = {step["stage"]: (step["value"], step["count"]) for step in dashboard()["funnel"]}

    assert steps == {
        "new": (1_111_111, 7),
        "qualified": (1_011_110, 5),
        "proposal": (1_011_110, 5),
        "negotiation": (1_001_100, 3),
        "won": (1_001_000, 2),
    }


def test_recent_activity_is_the_ten_latest_entries_of_any_kind(client, dashboard, saved):
    contact, deal = saved.contact("Ana"), saved.deal("Website")
    for day in range(1, 13):
        saved.activity(contact_id=contact, description=f"day {day}", occurred_at=datetime(2026, 12, day))
    client.post(f"/api/deals/{deal}/move", json={"stage": "won", "index": 0})

    recent = dashboard()["recent_activity"]

    assert len(recent) == 10
    assert (recent[0]["description"], recent[0]["deal_id"], recent[0]["deal_name"]) == (
        "Moved from New to Won",
        deal,
        "Website",
    )
    assert (recent[1]["description"], recent[1]["contact_name"]) == ("day 12", "Ana")
    assert recent[-1]["description"] == "day 4"


def test_follow_ups_are_overdue_or_due_within_14_days(dashboard, saved):
    contact = saved.contact()
    for days in (15, 14, 0, -1, -40):
        saved.activity(
            contact_id=contact, description=str(days), follow_up_date=TODAY + timedelta(days=days)
        )
    saved.activity(contact_id=contact, description="done", follow_up_date=TODAY, done=True)
    saved.activity(contact_id=contact, description="no follow-up")

    figures = dashboard()

    assert [f["description"] for f in figures["follow_ups"]] == ["-40", "-1", "0", "14"]
    assert figures["summary"]["overdue_follow_ups"] == 2
