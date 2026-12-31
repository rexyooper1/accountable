"""Database connections for the endpoints: `Reading` to look, `Writing` to change."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection

from app import db


def _reading() -> Iterator[Connection]:
    with db.reading() as conn:
        yield conn


def _writing() -> Iterator[Connection]:
    with db.writing() as conn:
        yield conn


# "function" scope saves the change before the reply is sent, so the browser can't be told that
# something was saved when it wasn't.
Reading = Annotated[Connection, Depends(_reading, scope="function")]
Writing = Annotated[Connection, Depends(_writing, scope="function")]
