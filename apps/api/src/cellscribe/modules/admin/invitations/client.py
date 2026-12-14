from ipaddress import ip_address

from fastapi import Request

from cellscribe.core.config import Network, Settings

UNKNOWN = "unknown"


def is_trusted(address: str, forwarders: tuple[Network, ...]) -> bool:
    try:
        return any(ip_address(address) in network for network in forwarders)
    except ValueError:
        return False


def client_address(request: Request) -> str:
    settings = request.app.state.settings
    forwarders = settings.trusted_forwarders if isinstance(settings, Settings) else ()
    peer = request.client.host if request.client is not None else UNKNOWN
    if not is_trusted(peer, forwarders):
        return peer
    chain = [part.strip() for part in request.headers.get("x-forwarded-for", "").split(",") if part.strip()]
    for each in reversed(chain):
        if not is_trusted(each, forwarders):
            return each
    return peer


# The client address of a request: the peer, or the right-most untrusted entry a trusted forwarder passed.
