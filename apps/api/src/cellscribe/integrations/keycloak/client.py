import logging
import re
from collections.abc import Mapping
from typing import Literal
from urllib.parse import quote

import httpx2

from cellscribe.integrations.keycloak.settings import KeycloakSettings, load_keycloak_settings

logger = logging.getLogger("cellscribe.keycloak")

TIMEOUT_SECONDS = 10.0
Outcome = Literal["done", "account_missing"]
SUBJECT = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,127}")


class KeycloakError(Exception):
    pass


class KeycloakClient:
    def __init__(
        self, settings: KeycloakSettings, transport: httpx2.AsyncBaseTransport | None = None
    ) -> None:
        self.settings = settings
        self._http = httpx2.AsyncClient(
            transport=transport, timeout=TIMEOUT_SECONDS, follow_redirects=False, trust_env=False
        )

    @property
    def issuer(self) -> str:
        return self.settings.issuer

    async def _token(self) -> str:
        base = f"{self.settings.admin_url}/realms/{self.settings.realm}"
        answer = await self._http.post(
            f"{base}/protocol/openid-connect/token",
            data={
                "grant_type": "client_credentials",
                "client_id": self.settings.client_id,
                "client_secret": self.settings.secret.get_secret_value(),
            },
        )
        token = answer.json().get("access_token") if answer.status_code == 200 else None
        if not isinstance(token, str):
            logger.error("keycloak refused the sync client's token request: %s", answer.status_code)
            raise KeycloakError("token")
        return token

    def _user_url(self, subject: str) -> str:
        if not SUBJECT.fullmatch(subject):
            raise KeycloakError("subject")
        checked = subject
        realm = quote(self.settings.realm, safe="")
        return f"{self.settings.admin_url}/admin/realms/{realm}/users/{quote(checked, safe='')}"

    async def _send(self, method: str, url: str, token: str, body: Mapping[str, object] | None) -> int:
        headers = {"Authorization": f"Bearer {token}"}
        answer = await self._http.request(method, url, headers=headers, json=body)
        if answer.status_code >= 500 or answer.status_code in (401, 403, 429):
            raise KeycloakError(f"{method} {answer.status_code}")
        return answer.status_code

    async def set_enabled(self, subject: str, enabled: bool) -> Outcome:
        token = await self._token()
        found = await self._send("PUT", self._user_url(subject), token, {"enabled": enabled})
        if found == 404:
            return "account_missing"
        if found >= 400:
            raise KeycloakError(f"PUT {found}")
        if not enabled:
            await self._send("POST", f"{self._user_url(subject)}/logout", token, None)
        return "done"

    async def close(self) -> None:
        await self._http.aclose()


class LazyKeycloak:
    def __init__(self, environ: Mapping[str, str]) -> None:
        self._environ = dict(environ)
        self._client: KeycloakClient | None = None

    def get(self) -> KeycloakClient:
        if self._client is None:
            self._client = KeycloakClient(load_keycloak_settings(self._environ))
        return self._client


# The Keycloak admin client: a client-credentials token, then PUT users/{sub} and, when disabling, logout.
