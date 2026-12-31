"""The SQLite database: its tables, and connections to it."""

import os
from collections.abc import Iterator
from contextlib import contextmanager
from decimal import ROUND_HALF_UP, Decimal
from functools import lru_cache
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    Numeric,
    String,
    Table,
    Text,
    TypeDecorator,
    create_engine,
    event,
    false,
)

from app.stages import STAGES

DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "accountable.db"
CENT = Decimal("0.01")

metadata = MetaData()


class Money(TypeDecorator):
    """US dollars and cents. SQLite has no decimal type, so round to the cent both ways."""

    impl = Numeric(14, 2, asdecimal=False)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return None if value is None else float(to_cents(value))

    def process_result_value(self, value, dialect):
        return None if value is None else to_cents(value)


def to_cents(value: Decimal | float | int) -> Decimal:
    return Decimal(str(value)).quantize(CENT, ROUND_HALF_UP)


def one_of(column: str, values: tuple[str, ...]) -> CheckConstraint:
    return CheckConstraint(Column(column, String).in_(values), name=f"{column}_is_known")


def timestamps() -> tuple[Column, Column]:
    return (
        Column("created_at", DateTime, nullable=False),
        Column("updated_at", DateTime, nullable=False),
    )


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False, default="lead"),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    *timestamps(),
    one_of("status", ("lead", "qualified", "customer")),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("stage", String, nullable=False),
    Column("value", Money, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    # Set when a deal is won or lost, so that reopening it brings the date back.
    Column("expected_close_date_before_close", Date),
    # The deal's place in its column on the board, from 0 at the top.
    Column("position", Integer, nullable=False),
    # Required by the forms, but empty once the organization has been deleted.
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    *timestamps(),
    one_of("stage", STAGES),
    CheckConstraint("value >= 0", name="value_is_not_negative"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="probability_is_a_percentage"),
    Index("ix_deals_stage_position", "stage", "position"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False, index=True),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False, server_default=false()),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    *timestamps(),
    one_of("type", ("note", "call", "email", "stage_change")),
    CheckConstraint(
        "(contact_id IS NULL) != (deal_id IS NULL)", name="belongs_to_one_contact_or_deal"
    ),
    Index("ix_activities_follow_up", "follow_up_date", "done"),
)


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB_PATH") or DEFAULT_PATH).resolve()


def get_engine() -> Engine:
    return _engine_for(database_path())


@lru_cache
def _engine_for(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")

    @event.listens_for(engine, "connect")
    def set_up(dbapi_connection, _record) -> None:
        # Let SQLAlchemy, not the driver, decide when a transaction begins (see `begin`).
        dbapi_connection.isolation_level = None
        # SQLite ignores foreign keys, and so the delete rules, unless asked on each connection.
        dbapi_connection.execute("PRAGMA foreign_keys = ON")

    @event.listens_for(engine, "begin")
    def begin(connection: Connection) -> None:
        # A change takes its turn from the start, so two at once can't both read the old places.
        writing_now = connection.get_execution_options().get("writing")
        connection.exec_driver_sql("BEGIN IMMEDIATE" if writing_now else "BEGIN")

    return engine


@contextmanager
def reading() -> Iterator[Connection]:
    with get_engine().connect() as connection:
        yield connection


@contextmanager
def writing() -> Iterator[Connection]:
    """One transaction: everything inside is saved together, or nothing is."""
    with get_engine().connect().execution_options(writing=True) as connection:
        with connection.begin():
            yield connection
