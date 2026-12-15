import pytest
from pydantic import SecretStr

from cellscribe.integrations.keycloak.client import KeycloakClient, KeycloakError
from cellscribe.integrations.keycloak.settings import KeycloakSettings
from cellscribe.tests.tokens import ISSUER


def client() -> KeycloakClient:
    settings = KeycloakSettings(
        client_id="cellscribe-identity-sync",
        secret=SecretStr("not-a-real-secret"),
        admin_url="http://keycloak.test",
        issuer=ISSUER,
    )
    return KeycloakClient(settings)


def test_a_normal_subject_goes_into_the_path() -> None:
    url = client()._user_url("0b8c6f1e-1111-4222-8333-944455556666")
    assert url.endswith("/users/0b8c6f1e-1111-4222-8333-944455556666")


@pytest.mark.parametrize("subject", ["..", "../admin", "a/b", "a?x=1", "a#b", "", " a", "a\nb", "x" * 129])
def test_a_subject_that_could_change_the_path_is_refused(subject: str) -> None:
    with pytest.raises(KeycloakError):
        client()._user_url(subject)


# B184: the stored subject is checked and quoted before it reaches a Keycloak URL.
