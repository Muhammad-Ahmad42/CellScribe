import os
from collections.abc import Mapping
from dataclasses import dataclass

from cellscribe.core.problems import UNAVAILABLE, ProblemError

DOMAIN_VARIABLE = "CELLSCRIBE_MAILBOX_DOMAIN"
REGION_VARIABLE = "CELLSCRIBE_DATA_REGION"


@dataclass(frozen=True)
class HostedSettings:
    mailbox_domain: str
    data_region: str


def hosted_settings(environ: Mapping[str, str] | None = None) -> HostedSettings:
    source = os.environ if environ is None else environ
    domain = source.get(DOMAIN_VARIABLE, "").strip().lower()
    region = source.get(REGION_VARIABLE, "").strip()
    if not domain or not region:
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "30"})
    return HostedSettings(domain, region)


# The hosted mail domain and the data region the deployment fixes, read from the environment on use.
