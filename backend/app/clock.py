"""The one source of "today" and "now", in the computer's local time, so tests can fix both."""

from datetime import date, datetime


def now() -> datetime:
    return datetime.now()


def today() -> date:
    return now().date()
