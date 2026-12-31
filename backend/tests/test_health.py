import pytest
from fastapi.testclient import TestClient


def test_the_backend_says_it_is_healthy():
    from app.main import create_app

    with TestClient(create_app(), base_url="http://localhost") as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize(
    "host, status",
    [("localhost:5173", 200), ("127.0.0.1:8000", 200), ("evil.example", 400), ("localhost.evil.example:8000", 400)],
)
def test_only_requests_addressed_to_this_computer_are_answered(client, host, status):
    # Otherwise another website could point its own name at this computer and read everything.
    assert client.get("/api/contacts", headers={"Host": host}).status_code == status


def test_an_unexpected_error_is_explained(monkeypatch, own_database):
    from app.main import create_app
    from app.services import records

    def fail(_conn):
        raise RuntimeError("a bug")

    monkeypatch.setattr(records, "list_deals", fail)
    app = create_app()
    with TestClient(app, base_url="http://localhost", raise_server_exceptions=False) as client:
        response = client.get("/api/deals")
    assert response.status_code == 500
    assert response.json()["detail"].startswith("Something went wrong in Accountable")
