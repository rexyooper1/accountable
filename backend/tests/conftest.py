from collections.abc import Iterator
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Connection, insert, select

from app import clock, db
from app.main import create_app
from app.schemas import DealIn
from app.services import deals as deal_rules

NOW = datetime(2026, 12, 17, 10, 30)


class Clock:
    """Lets a test decide what time it is."""

    def __init__(self) -> None:
        self.now = NOW

    def set(self, *args: int) -> None:
        self.now = datetime(*args)


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    fixed = Clock()
    monkeypatch.setattr(clock, "now", lambda: fixed.now)
    return fixed


@pytest.fixture(autouse=True)
def own_database(tmp_path, monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Every test gets a new database file, never the real one."""
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(tmp_path / "test.db"))
    if db.database_path() == db.DEFAULT_PATH:
        pytest.exit("The tests must not use the real database", returncode=1)
    yield
    db.get_engine().dispose()


@pytest.fixture
def conn() -> Iterator[Connection]:
    with db.writing() as connection:
        db.metadata.create_all(connection)
        yield connection


class Make:
    """Adds records with sensible defaults, so a test only states what matters to it."""

    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def organization(self, name: str = "Northwind Traders", **fields) -> int:
        return self._insert(db.organizations, name=name, **fields)

    def contact(self, name: str = "Ana Sousa", **fields) -> int:
        return self._insert(db.contacts, name=name, **fields)

    def activity(self, **fields) -> int:
        values = {"type": "note", "description": "Spoke briefly", "occurred_at": NOW} | fields
        return self._insert(db.activities, **values)

    def deal(self, name: str = "New website", **fields) -> int:
        if "organization_id" not in fields:
            fields["organization_id"] = self.organization()
        values = {"name": name, "stage": "new", "value": 1000} | fields
        return deal_rules.create(self.conn, DealIn(**values))

    def _insert(self, table, **values) -> int:
        now = clock.now()
        values = {"created_at": now, "updated_at": now} | values
        return self.conn.execute(insert(table).values(**values)).inserted_primary_key[0]


@pytest.fixture
def make(conn: Connection) -> Make:
    return Make(conn)


@pytest.fixture
def fetch(conn: Connection):
    """Reads one row, or None when it's gone."""

    def read(table, id_: int):
        return conn.execute(select(table).where(table.c.id == id_)).mappings().one_or_none()

    return read


@pytest.fixture
def client() -> Iterator[TestClient]:
    """The whole app, on a database that exists already and is empty."""
    with db.writing() as connection:
        db.metadata.create_all(connection)
    with TestClient(create_app(), base_url="http://localhost") as test_client:
        yield test_client


@pytest.fixture
def saved():
    """Like `make`, but each record is saved at once so that the app sees it."""

    class Saved:
        def __getattr__(self, kind: str):
            def add(*args, **fields) -> int:
                with db.writing() as connection:
                    return getattr(Make(connection), kind)(*args, **fields)

            return add

    return Saved()
