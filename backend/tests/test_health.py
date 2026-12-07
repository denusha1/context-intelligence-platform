from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness_without_database_configuration(monkeypatch) -> None:
    from app.api.v1 import health

    monkeypatch.setattr(health, "check_database", lambda: True)
    with TestClient(app) as client:
        response = client.get("/api/v1/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


def test_readiness_returns_unavailable_when_database_fails(monkeypatch) -> None:
    from sqlalchemy.exc import OperationalError

    from app.api.v1 import health

    def fail_check() -> bool:
        raise OperationalError("SELECT 1", {}, RuntimeError("unavailable"))

    monkeypatch.setattr(health, "check_database", fail_check)
    with TestClient(app) as client:
        response = client.get("/api/v1/ready")
    assert response.status_code == 503
    assert response.json() == {"detail": "Service is not ready"}


def test_application_starts() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
