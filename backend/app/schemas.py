"""What the API accepts and returns, and the plain words for what's wrong with a request."""

import re
from collections.abc import Iterable, Mapping
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    Field,
    PlainSerializer,
    StringConstraints,
)

from app.stages import Stage

ContactStatus = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

# One message per field covers both a missing answer and one that can't be used.
MESSAGES = {
    "name": "Enter a name",
    "email": "Enter an email address like name@example.com",
    "status": "Choose a status",
    "stage": "Choose a stage",
    "value": "Enter a value of zero or more",
    "probability": "Enter a whole number from 0 to 100",
    "close_date": "Enter a date",
    "organization_id": "Choose an organization",
    "contact_id": "Choose a contact",
    "type": "Choose a type",
    "description": "Enter a description",
    "occurred_at": "Enter a date and time",
    "follow_up_date": "Enter a date",
}


def field_messages(errors: Iterable[Mapping[str, Any]]) -> dict[str, str]:
    """Turns Pydantic's errors into one plain message per field."""
    fields = [str(error["loc"][-1]) if error["loc"] else "form" for error in errors]
    return {field: MESSAGES.get(field, "Check this field") for field in fields}


def _blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        value = value.strip()
    return None if value == "" else value


def _looks_like_email(value: str | None) -> str | None:
    if value is not None and not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@.]+", value):
        raise ValueError("not an email address")
    return value


def _full_year(value: date | None) -> date | None:
    """Refuses the year 27, which is what a date field makes of a year typed with two digits."""
    if value is not None and value.year < 1900:
        raise ValueError("not a full year")
    return value


def _to_local_time(value: datetime) -> datetime:
    return value.astimezone().replace(tzinfo=None) if value.tzinfo else value


RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
OptionalDate = Annotated[
    date | None, BeforeValidator(_blank_to_none), AfterValidator(_full_year)
]
LocalTime = Annotated[datetime, AfterValidator(_full_year), AfterValidator(_to_local_time)]


class OrganizationIn(BaseModel):
    name: RequiredText
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class ContactIn(BaseModel):
    name: RequiredText
    email: Annotated[OptionalText, AfterValidator(_looks_like_email)] = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: ContactStatus = "lead"
    organization_id: int | None = None


class DealIn(BaseModel):
    """A deal as a form sends it.

    When the stage changes, leaving out `probability` or `close_date` lets the deal rules set
    them, as they do on the board. Sending one keeps what was entered.
    """

    name: RequiredText
    stage: Stage
    value: Annotated[Decimal, Field(ge=0, lt=1_000_000_000_000)]
    organization_id: int
    contact_id: int | None = None
    probability: Annotated[int, Field(ge=0, le=100)] | None = None
    close_date: OptionalDate = None


class MoveIn(BaseModel):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class ActivityIn(BaseModel):
    type: ActivityType
    description: RequiredText
    occurred_at: LocalTime
    follow_up_date: OptionalDate = None
    contact_id: int | None = None
    deal_id: int | None = None


class ActivityUpdate(BaseModel):
    """An edit to an activity. It stays with the contact or deal it was logged on."""

    type: ActivityType
    description: RequiredText
    occurred_at: LocalTime
    follow_up_date: OptionalDate = None


class DoneIn(BaseModel):
    done: bool


# What the API returns. Money is sent as a plain JSON number.

Money = Annotated[Decimal, PlainSerializer(float, return_type=float)]


class OrganizationOut(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value: Money


class ContactOut(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: ContactStatus
    organization_id: int | None
    organization_name: str | None


class DealOut(BaseModel):
    id: int
    name: str
    stage: Stage
    value: Money
    probability: int
    expected_revenue: Money
    close_date: date | None
    # What the close date would become if a won or lost deal were moved back to an open stage.
    reopened_close_date: date | None
    late: bool
    position: int
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None


class OrganizationPage(OrganizationOut):
    contacts: list[ContactOut]
    deals: list[DealOut]


class ContactPage(ContactOut):
    deals: list[DealOut]


class EntryOut(BaseModel):
    """One entry in a timeline, with the contact or deal it was logged on."""

    id: int
    type: Literal["note", "call", "email", "stage_change"]
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    done: bool
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None


class DeleteImpact(BaseModel):
    """How many linked records a delete would unlink or remove."""

    contacts: int = 0
    deals: int = 0
    activities: int = 0


class Summary(BaseModel):
    won_this_month: Money
    won_last_month: Money
    open_count: int
    open_value: Money
    expected_revenue: Money
    win_rate: float | None
    overdue_follow_ups: int


class MonthOut(BaseModel):
    month: str
    revenue: Money
    won: int
    lost: int


class StageOut(BaseModel):
    stage: Stage
    count: int
    value: Money
    expected_revenue: Money


class FunnelStep(BaseModel):
    stage: Stage
    count: int
    value: Money


class DashboardOut(BaseModel):
    today: date
    summary: Summary
    months: list[MonthOut]
    stages: list[StageOut]
    funnel: list[FunnelStep]
    recent_activity: list[EntryOut]
    follow_ups: list[EntryOut]
