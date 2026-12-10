import pytest
from pydantic import ValidationError

from cellscribe.core.db.bootstrap import passwords_from
from cellscribe.core.db.settings import database_url, load_database_settings, password_variable

BASE = {
    "CELLSCRIBE_DATABASE_HOST": "127.0.0.1",
    "CELLSCRIBE_DATABASE_PORT": "55440",
    "CELLSCRIBE_DATABASE_NAME": "cellscribe",
}


def test_the_app_login_reads_every_value_from_the_environment() -> None:
    settings = load_database_settings("app", {**BASE, "CELLSCRIBE_DATABASE_APP_PASSWORD": "s3cret"})
    url = database_url(settings)
    assert (url.drivername, url.username, url.host, url.port, url.database) == (
        "postgresql+psycopg",
        "cs_app",
        "127.0.0.1",
        55440,
        "cellscribe",
    )
    assert "s3cret" not in repr(settings)


@pytest.mark.parametrize("missing", [*BASE, "CELLSCRIBE_DATABASE_APP_PASSWORD"])
def test_no_value_has_a_default(missing: str) -> None:
    environ = {**BASE, "CELLSCRIBE_DATABASE_APP_PASSWORD": "s3cret"}
    environ.pop(missing)
    with pytest.raises(ValidationError):
        load_database_settings("app", environ)


def test_an_empty_password_is_refused() -> None:
    with pytest.raises(ValidationError):
        load_database_settings("app", {**BASE, "CELLSCRIBE_DATABASE_APP_PASSWORD": ""})


def test_each_login_has_its_own_password_variable() -> None:
    assert password_variable("migrator") == "CELLSCRIBE_DATABASE_MIGRATOR_PASSWORD"
    found = passwords_from({password_variable("app"): "a", password_variable("operator"): ""})
    assert found == {"cs_app": "a"}


# Database settings: names in the environment, no default values, no password in a repr.
