import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from cellscribe.core.config import load_settings
from cellscribe.main import create_app


def test_liveness_answers_ok(client: TestClient) -> None:
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_docs_are_off_when_disabled(client: TestClient) -> None:
    assert client.get("/openapi.json").status_code == 404
    assert client.get("/docs").status_code == 404


def test_liveness_is_left_out_of_the_schema() -> None:
    environ = {
        "CELLSCRIBE_ENVIRONMENT": "test",
        "CELLSCRIBE_API_DOCS": "true",
        "CELLSCRIBE_TRUSTED_FORWARDERS": "",
    }
    app = create_app(load_settings(environ))
    paths = TestClient(app).get("/openapi.json").json()["paths"]
    assert "/healthz" not in paths


def test_a_missing_environment_is_refused() -> None:
    with pytest.raises(ValidationError):
        load_settings({})


@pytest.mark.parametrize("environment", ["development", "test", "production"])
def test_docs_stay_off_unless_asked_for(environment: str) -> None:
    settings = load_settings({"CELLSCRIBE_ENVIRONMENT": environment, "CELLSCRIBE_TRUSTED_FORWARDERS": ""})
    assert settings.docs_enabled is False


def test_unknown_environment_is_refused() -> None:
    with pytest.raises(ValidationError):
        load_settings({"CELLSCRIBE_ENVIRONMENT": "staging", "CELLSCRIBE_TRUSTED_FORWARDERS": ""})


# Covers the app factory, the settings and the liveness endpoint.
