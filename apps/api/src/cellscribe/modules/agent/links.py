import re
from urllib.parse import urlsplit

URL = re.compile(r"https?://[^\s<>\"')]+", re.IGNORECASE)


def strip_links(text: str, allowlist: tuple[str, ...]) -> str:
    allowed = {each.lower() for each in allowlist}

    def keep(found: re.Match[str]) -> str:
        host = (urlsplit(found.group(0)).hostname or "").lower()
        return found.group(0) if host in allowed else ""

    return re.sub(r"[ \t]{2,}", " ", URL.sub(keep, text)).strip()


# Removes every link whose host is not on the workspace's allowlist.
