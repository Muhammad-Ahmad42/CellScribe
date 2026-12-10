from collections.abc import Mapping
from dataclasses import dataclass

from cellscribe.core.authz.capabilities import Capability as Cap
from cellscribe.core.authz.roles import Role
from cellscribe.core.releases import Release

OA, WA, MG, RV = Role.ORGANISATION_ADMIN, Role.WORKSPACE_ADMIN, Role.MANAGER, Role.REVIEWER
EN, FE, CA, VW = Role.ENGINEER, Role.FIELD_ENGINEER, Role.CARE_AGENT, Role.VIEWER
READERS = (WA, MG, RV, EN, VW)
EVERYONE = (OA, *READERS, FE, CA)


@dataclass(frozen=True)
class Grant:
    roles: frozenset[Role]
    release: Release


def to(roles: tuple[Role, ...], release: Release = Release.MVP) -> Grant:
    return Grant(frozenset(roles), release)


def readers(release: Release = Release.MVP, *more: Role) -> Grant:
    return to((*READERS, *more), release)


V1, V2 = Release.V1, Release.V2

GRANTS: Mapping[Cap, Grant] = {
    Cap.ORGANISATIONS_MANAGE: to((OA,)),
    Cap.WORKSPACES_READ: to((OA,)),
    Cap.WORKSPACES_MANAGE: to((OA,)),
    Cap.USERS_MANAGE: to((OA,)),
    Cap.MEMBERS_MANAGE: to((OA,)),
    Cap.ROLES_READ: to(EVERYONE),
    Cap.SSO_MANAGE: to((OA,), V1),
    Cap.USAGE_READ: to((OA,), V1),
    Cap.BILLING_MANAGE: to((OA,), V1),
    Cap.LICENCE_READ: to((OA,), V1),
    Cap.LICENCE_MANAGE: to((OA,), V1),
    Cap.DEPLOYMENTS_READ: to((OA,), V1),
    Cap.JOBS_READ: readers(),
    Cap.JOBS_RETRY: to((WA, EN)),
    Cap.SOURCES_READ: readers(),
    Cap.SOURCES_MANAGE: to((WA,)),
    Cap.FILES_UPLOAD: to((WA, EN)),
    Cap.LOADS_READ: readers(),
    Cap.THREADS_READ: readers(),
    Cap.QUARANTINE_READ: readers(),
    Cap.QUARANTINE_RELEASE: to((WA,)),
    Cap.QUARANTINE_DELETE: to((WA,)),
    Cap.KPIS_READ: readers(),
    Cap.KPIS_MANAGE: to((WA,)),
    Cap.GROUPS_READ: readers(),
    Cap.CELLS_MANAGE: to((WA,)),
    Cap.CELLS_READ: readers(V1, FE),
    Cap.CELLS_LOCATE: readers(V1, CA),
    Cap.ISSUES_READ: readers(),
    Cap.ANALYSES_READ: readers(),
    Cap.ANALYSES_RUN: to((EN, WA)),
    Cap.FAULT_SIGNATURES_READ: readers(),
    Cap.FORECASTS_READ: readers(V1),
    Cap.ENERGY_SAVINGS_READ: readers(V2),
    Cap.NOTES_READ: readers(),
    Cap.NOTES_EDIT: to((EN, RV, MG)),
    Cap.NOTES_APPROVE: to((RV, MG)),
    Cap.ISSUES_LABEL: to((EN, RV, MG)),
    Cap.LIBRARY_ACTIONS_READ: readers(),
    Cap.LIBRARY_ACTIONS_MANAGE: to((WA,)),
    Cap.QUESTIONS_ASK: to((EN, MG), V1),
    Cap.KNOWLEDGE_READ: readers(V1),
    Cap.KNOWLEDGE_MANAGE: to((WA,), V1),
    Cap.APPROVALS_READ: readers(Release.MVP, CA),
    Cap.APPROVALS_DECIDE_REPLY: to((RV, MG)),
    Cap.APPROVALS_DECIDE_COMPLAINT_REPLY: to((CA, RV, MG)),
    Cap.APPROVALS_DECIDE_REPORT: to((RV, MG)),
    Cap.APPROVALS_DECIDE_RECIPIENT_LIST_CHANGE: to((WA,)),
    Cap.APPROVALS_DECIDE_EXTERNAL_REPLY: to((MG,), V1),
    Cap.APPROVALS_DECIDE_COMPLIANCE_PACK: to((MG,), V1),
    Cap.APPROVALS_DECIDE_TICKET: to((RV,), V1),
    Cap.APPROVALS_DECIDE_CHANGE_DRAFT: to((RV,), V2),
    Cap.APPROVERS_MANAGE: to((WA,)),
    Cap.ISSUES_TRIAGE: to((EN,), V1),
    Cap.CHANGES_READ: readers(V1),
    Cap.CHANGES_REGISTER: to((EN,), V1),
    Cap.VERIFICATIONS_RUN: to((EN,), V1),
    Cap.CHANGE_PROPOSALS_READ: readers(V2),
    Cap.CHANGE_PROPOSALS_CREATE: to((EN,), V2),
    Cap.REPORTS_READ: readers(),
    Cap.REPORTS_CREATE: to((EN, MG, WA)),
    Cap.COMPLIANCE_PACKS_READ: readers(V1),
    Cap.COMPLIANCE_PACKS_EDIT: to((EN, MG), V1),
    Cap.RECIPIENT_LISTS_READ: readers(),
    Cap.RECIPIENT_LISTS_MANAGE: to((WA,)),
    Cap.SCHEDULES_READ: readers(),
    Cap.SCHEDULES_MANAGE: to((WA,)),
    Cap.BRANDING_READ: readers(),
    Cap.BRANDING_MANAGE: to((WA,)),
    Cap.AGENT_RUNS_READ: readers(),
    Cap.AGENT_RUNS_RERUN: to((WA, EN)),
    Cap.AGENT_SETTINGS_READ: readers(),
    Cap.AGENT_SETTINGS_MANAGE: to((WA,)),
    Cap.REPLIES_READ: readers(Release.MVP, CA),
    Cap.REPLIES_EDIT: to((RV, MG)),
    Cap.COMPLAINTS_READ: readers(Release.MVP, CA),
    Cap.COMPLAINTS_REPLY: to((CA,)),
    Cap.VISITS_READ: readers(V1, FE),
    Cap.VISITS_PLAN: to((EN,), V1),
    Cap.FIELD_SESSIONS_READ: readers(V1, FE),
    Cap.FIELD_SESSIONS_RECORD: to((FE,), V1),
    Cap.FIELD_SESSIONS_EXPORT: to((EN,), V1),
    Cap.DEVICES_ENROLL: to((FE,), V1),
    Cap.DEVICES_READ: readers(V1),
    Cap.DEVICES_MANAGE: to((WA,), V1),
    Cap.MEMBERS_READ: to((WA, EN)),
    Cap.SETTINGS_READ: readers(),
    Cap.SETTINGS_MANAGE: to((WA,)),
    Cap.AUDIT_READ: to((WA, MG, VW)),
    Cap.AUDIT_VERIFY: to((WA,)),
    Cap.SERVICE_HEALTH_READ: to((WA,)),
    Cap.SUPPORT_GRANTS_MANAGE: to((WA,)),
    Cap.DIAGNOSTICS_DOWNLOAD: to((WA,), V1),
    Cap.INTEGRATIONS_READ: readers(V1),
    Cap.INTEGRATIONS_MANAGE: to((WA,), V1),
    Cap.API_KEYS_MANAGE: to((WA,), V1),
    Cap.MANAGER_VIEWS_READ: to((MG, VW), V1),
}


# The Roles and Release columns of the 07b §4 registry: the roles holding each capability, and its release.
