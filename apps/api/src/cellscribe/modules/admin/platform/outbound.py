import asyncio
import ipaddress
import socket
from urllib.parse import urljoin, urlsplit

import httpx2

MAX_REDIRECTS = 3
TIMEOUT_SECONDS = 5.0
REDIRECTS = frozenset({301, 302, 303, 307, 308})


class OutboundRefusedError(Exception):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


def is_public(address: str) -> bool:
    try:
        return ipaddress.ip_address(address).is_global
    except ValueError:
        return False


async def resolve(host: str) -> list[str]:
    loop = asyncio.get_running_loop()
    try:
        found = await loop.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    except OSError:
        return []
    return [str(entry[4][0]) for entry in found]


async def check_address(url: str) -> None:
    parts = urlsplit(url)
    host = parts.hostname or ""
    if parts.scheme != "https" or not host or parts.username or parts.password:
        raise OutboundRefusedError("The address must be a full https address.")
    try:
        ipaddress.ip_address(host)
        addresses = [host]
    except ValueError:
        addresses = await resolve(host)
    if not addresses:
        raise OutboundRefusedError("The address does not resolve.")
    if not all(is_public(each) for each in addresses):
        raise OutboundRefusedError("The address points inside a private network.")


def make_client() -> httpx2.AsyncClient:
    return httpx2.AsyncClient(follow_redirects=False, trust_env=False, timeout=TIMEOUT_SECONDS)


async def fetch(
    client: httpx2.AsyncClient, method: str, url: str, headers: dict[str, str] | None = None
) -> httpx2.Response:
    current = url
    for _ in range(MAX_REDIRECTS + 1):
        await check_address(current)
        try:
            response = await client.request(method, current, headers=headers)
        except httpx2.HTTPError as error:
            raise OutboundRefusedError("The system did not answer.") from error
        location = response.headers.get("location")
        if response.status_code not in REDIRECTS or location is None:
            return response
        current = urljoin(current, location)
    raise OutboundRefusedError("The system redirected too many times.")


# The one outbound path for admin-set addresses: https only, public addresses only, every hop checked.
