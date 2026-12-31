"""The dashboard's figures, worked out by the database for today."""

from datetime import date, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import Connection, case, func, select

from app import clock
from app.db import activities, deals, to_cents
from app.services import timeline
from app.services.records import VALUE_IN_CENTS, count, from_cents
from app.stages import FUNNEL_STAGES, OPEN_STAGES, label

FOLLOW_UP_DAYS = 14
RECENT_ENTRIES = 10


def figures(conn: Connection) -> dict[str, Any]:
    today = clock.today()
    months = _months(conn, today)
    stages, expected_revenue = _open_stages(conn)
    won, lost = (sum(month[key] for month in months) for key in ("won", "lost"))
    return {
        "today": today,
        "summary": {
            "won_this_month": months[-1]["revenue"],
            "won_last_month": months[-2]["revenue"],
            "open_count": sum(stage["count"] for stage in stages),
            "open_value": sum(stage["value"] for stage in stages),
            "expected_revenue": expected_revenue,
            "win_rate": 100 * won / (won + lost) if won + lost else None,
            "overdue_follow_ups": count(
                conn, activities, *_waiting(), activities.c.follow_up_date < today
            ),
        },
        "months": months,
        "stages": stages,
        "funnel": _funnel(conn),
        "recent_activity": _recent_activity(conn),
        "follow_ups": _follow_ups(conn, today),
    }


def _months(conn: Connection, today: date) -> list[dict[str, Any]]:
    """Deals won and lost in each of the last 12 months, by the date they closed."""
    index = today.year * 12 + today.month - 1
    starts = [date(i // 12, i % 12 + 1, 1) for i in range(index - 11, index + 2)]
    month = func.strftime("%Y-%m", deals.c.close_date)
    won, lost = deals.c.stage == "won", deals.c.stage == "lost"
    query = (
        select(
            month.label("month"),
            func.sum(case((won, VALUE_IN_CENTS), else_=0)).label("cents"),
            func.sum(case((won, 1), else_=0)).label("won"),
            func.sum(case((lost, 1), else_=0)).label("lost"),
        )
        .where(
            deals.c.stage.in_(("won", "lost")),
            deals.c.close_date >= starts[0],
            deals.c.close_date < starts[-1],
        )
        .group_by(month)
    )
    found = {row.month: row for row in conn.execute(query)}

    months = []
    for start in starts[:-1]:
        key = f"{start:%Y-%m}"
        row = found.get(key)
        months.append(
            {
                "month": key,
                "revenue": from_cents(row.cents if row else 0),
                "won": row.won if row else 0,
                "lost": row.lost if row else 0,
            }
        )
    return months


def _open_stages(conn: Connection) -> tuple[list[dict[str, Any]], Decimal]:
    """Each open stage's totals, and the expected revenue of them all."""
    query = (
        select(
            deals.c.stage,
            func.count().label("deals"),
            func.sum(VALUE_IN_CENTS).label("cents"),
            func.sum(VALUE_IN_CENTS * deals.c.probability).label("expected"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.stage)
    )
    found = {row.stage: row for row in conn.execute(query)}

    def expected(hundredths_of_cents: int) -> Decimal:
        return to_cents(Decimal(hundredths_of_cents) / 10_000)

    stages = [
        {
            "stage": stage,
            "count": row.deals if row else 0,
            "value": from_cents(row.cents if row else 0),
            "expected_revenue": expected(row.expected if row else 0),
        }
        for stage, row in ((stage, found.get(stage)) for stage in OPEN_STAGES)
    ]
    # Rounded once, not added up from the rounded stages, so it matches the board's total.
    return stages, expected(sum(row.expected for row in found.values()))


def _funnel(conn: Connection) -> list[dict[str, Any]]:
    """The value of the deals that reached each stage.

    A deal's furthest stage is the latest among its current one and every stage named in its
    stage-change entries. It counts there and at every stage before.
    """
    a = activities.c

    def furthest(column, matches) -> Any:
        ranks = [(matches(column, stage), rank) for rank, stage in enumerate(FUNNEL_STAGES)]
        return case(*reversed(ranks), else_=0)

    history = (
        select(
            a.deal_id,
            func.max(
                furthest(a.description, lambda text, stage: text.contains(label(stage)))
            ).label("rank"),
        )
        .where(a.type == "stage_change")
        .group_by(a.deal_id)
        .subquery()
    )
    now = furthest(deals.c.stage, lambda column, stage: column == stage)
    # With two arguments, SQLite's max() picks the larger.
    rank = func.max(now, func.coalesce(history.c.rank, 0)).label("rank")
    reached = (
        select(rank, VALUE_IN_CENTS.label("cents"))
        .select_from(deals.outerjoin(history, history.c.deal_id == deals.c.id))
        .subquery()
    )
    query = select(
        reached.c.rank, func.count().label("deals"), func.sum(reached.c.cents).label("cents")
    ).group_by(reached.c.rank)
    found = conn.execute(query).all()

    return [
        {
            "stage": stage,
            "count": sum(row.deals for row in found if row.rank >= rank),
            "value": from_cents(sum(row.cents for row in found if row.rank >= rank)),
        }
        for rank, stage in enumerate(FUNNEL_STAGES)
    ]


def _recent_activity(conn: Connection) -> list[dict[str, Any]]:
    query = timeline.newest_first(timeline.entries()).limit(RECENT_ENTRIES)
    return [dict(row) for row in conn.execute(query).mappings()]


def _follow_ups(conn: Connection, today: date) -> list[dict[str, Any]]:
    """Overdue follow-ups and those due soon. By date, so the overdue ones come first."""
    last_day = today + timedelta(days=FOLLOW_UP_DAYS)
    query = (
        timeline.entries()
        .where(*_waiting(), activities.c.follow_up_date <= last_day)
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def _waiting() -> tuple[Any, ...]:
    return activities.c.follow_up_date.is_not(None), activities.c.done.is_(False)
