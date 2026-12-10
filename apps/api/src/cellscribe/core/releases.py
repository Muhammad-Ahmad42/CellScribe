from dataclasses import dataclass
from enum import StrEnum
from typing import Literal

FlagScope = Literal["organisation", "workspace"]


class Release(StrEnum):
    MVP = "mvp"
    V1 = "v1"
    V2 = "v2"


RELEASE_ORDER = (Release.MVP, Release.V1, Release.V2)
RELEASE_TIER = Release.MVP


def is_in_release(item: Release, tier: Release = RELEASE_TIER) -> bool:
    return RELEASE_ORDER.index(item) <= RELEASE_ORDER.index(tier)


class FlagName(StrEnum):
    WEB_WORKSPACE = "web_workspace"
    ALARMS = "alarms"
    HOURLY_DATA = "hourly_data"
    CHANGES = "changes"
    ASK = "ask"
    KNOWLEDGE_BASE = "knowledge_base"
    MANAGER_PAGES = "manager_pages"
    COMPLIANCE_PACKS = "compliance_packs"
    P1_TICKETS = "p1_tickets"
    EXTERNAL_SENDS = "external_sends"
    SINGLE_SIGN_ON = "single_sign_on"
    SITES_AND_CELLS = "sites_and_cells"
    INTEGRATIONS = "integrations"
    FIELD = "field"
    SELF_HOSTED = "self_hosted"
    PLANS_AND_LICENCE = "plans_and_licence"
    ENERGY_ADVISOR = "energy_advisor"
    CHANGE_PROPOSALS = "change_proposals"
    FIELD_KIT = "field_kit"
    ANOMALY_DETECTION = "anomaly_detection"
    WHITE_LABEL = "white_label"


@dataclass(frozen=True)
class FlagEntry:
    release: Release
    scope: FlagScope = "workspace"
    install_only: bool = False


ORGANISATION_FLAGS = {FlagName.SINGLE_SIGN_ON, FlagName.SELF_HOSTED, FlagName.PLANS_AND_LICENCE}
V2_FLAGS = {
    FlagName.ENERGY_ADVISOR,
    FlagName.CHANGE_PROPOSALS,
    FlagName.FIELD_KIT,
    FlagName.ANOMALY_DETECTION,
    FlagName.WHITE_LABEL,
}

FLAGS: dict[FlagName, FlagEntry] = {
    name: FlagEntry(
        release=Release.V2 if name in V2_FLAGS else Release.V1,
        scope="organisation" if name in ORGANISATION_FLAGS else "workspace",
        install_only=name is FlagName.SELF_HOSTED,
    )
    for name in FlagName
}


def flag_default(name: FlagName, tier: Release = RELEASE_TIER) -> bool:
    entry = FLAGS[name]
    return not entry.install_only and is_in_release(entry.release, tier)


# The release tier in code and the release flags of the contract, each with its release, scope and default.
