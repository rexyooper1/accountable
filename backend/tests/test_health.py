from fastapi.testclient import TestClient


def test_the_backend_says_it_is_healthy():
    from app.main import create_app

    with TestClient(create_app()) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
