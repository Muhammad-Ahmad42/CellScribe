import ipaddress
import re
from urllib.parse import urlsplit

NUMERIC_NAME = re.compile(r"\d+|0x[0-9a-f]+")


def is_local_host(host: str | None) -> bool:
    if not host:
        return False
    name = host.strip("[]").lower().rstrip(".")
    try:
        address = ipaddress.ip_address(name)
    except ValueError:
        if NUMERIC_NAME.fullmatch(name):
            return False
        return name == "localhost" or name.endswith((".localhost", ".local")) or "." not in name
    return address.is_loopback or address.is_private or address.is_link_local


def is_local_url(url: str) -> bool:
    return is_local_host(urlsplit(url).hostname)


# What counts as a local host: loopback, private, link-local, .local and single names, not digits or 0x.
