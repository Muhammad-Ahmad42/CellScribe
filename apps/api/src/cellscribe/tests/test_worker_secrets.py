import pytest

from cellscribe.core.worker_secrets import OPERATOR_LOGIN_VARIABLE, WorkerSecretError, refuse_worker_secrets


def test_clean_environment_passes() -> None:
    refuse_worker_secrets({"CELLSCRIBE_ENVIRONMENT": "production", "CELLSCRIBE_DATABASE_APP_PASSWORD": "x"})


@pytest.mark.parametrize(
    "name",
    ["CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_ID", "CELLSCRIBE_KEYCLOAK_SYNC_CLIENT_SECRET", OPERATOR_LOGIN_VARIABLE],
)
def test_names_the_variable_and_not_its_value(name: str) -> None:
    with pytest.raises(WorkerSecretError) as caught:
        refuse_worker_secrets({name: "hunter2"})
    assert name in str(caught.value)
    assert "hunter2" not in str(caught.value)


# The startup guard names the offending variable and never prints its value.
