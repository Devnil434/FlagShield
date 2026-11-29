from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint():

    response = client.get("/")

    assert response.status_code == 200

    assert response.json()["name"] == "FlagShield"


def test_health_endpoint():

    response = client.get("/api/health")

    assert response.status_code == 200

    assert response.json()["status"] == "healthy"


def test_overview_endpoint():
    response = client.get("/api/overview/")
    assert response.status_code == 200
    data = response.json()
    assert "services" in data
    assert "dependencies" in data
    assert "mapped_flags" in data
    assert "active_incidents" in data
    assert "recent_incidents" in data
    assert "recent_changes" in data