import { SOURCE_KEYS, type SourceKey } from "@/config/data-source";
import { ACCOUNT_VARIANTS } from "@/features/account/mocks/variants";
import { ADMIN_VARIANTS } from "@/features/admin/mocks/variants";
import { ANALYSES_VARIANTS } from "@/features/analyses/mocks/variants";
import { APPROVALS_VARIANTS } from "@/features/approvals/mocks/variants";
import { ASK_VARIANTS } from "@/features/ask/mocks/variants";
import { CHANGES_VARIANTS } from "@/features/changes/mocks/variants";
import { EMAIL_AGENT_VARIANTS } from "@/features/email-agent/mocks/variants";
import { FIELD_VARIANTS } from "@/features/field/mocks/variants";
import { KNOWLEDGE_VARIANTS } from "@/features/knowledge/mocks/variants";
import { MANAGER_VARIANTS } from "@/features/manager/mocks/variants";
import { NETWORK_VARIANTS } from "@/features/network/mocks/variants";
import { REPORTS_VARIANTS } from "@/features/reports/mocks/variants";
import { WORKLIST_VARIANTS } from "@/features/worklist/mocks/variants";
import { WORKSPACES_VARIANTS } from "@/features/workspaces/mocks/variants";
import { OUTGOING_VARIANTS } from "@/lib/approvals/mocks/outgoing-mock-state";
import { AT_LIMIT_VARIANT } from "@/lib/session/mocks/mock-session-times";
import { NO_SUPPORT_VARIANT } from "@/lib/session/mocks/public-settings.fixtures";
import { ERROR_FIXTURES } from "@/lib/mock";

export const COUNT_NONE = "none";
export const COUNT_MANY = "many";

export const SESSION_SHAPES = [
  "oneWorkspace",
  "manyWorkspaces",
  "noMembership",
  "longNames",
  "manyLongNames",
  "designedShell",
  "designedShellChanges",
  "selfHosted",
] as const;

export const NOTIFICATION_LISTS = [
  "long",
  "decided",
  "gone",
  "allRead",
  "workspaceAdmin",
  "serviceAlerts",
  "chainBroken",
] as const;

const OWN_VARIANTS: Readonly<Record<SourceKey, readonly string[]>> = {
  session: [AT_LIMIT_VARIANT, ...SESSION_SHAPES, NO_SUPPORT_VARIANT],
  events: [],
  approvals: [COUNT_NONE, COUNT_MANY, ...APPROVALS_VARIANTS],
  account: [COUNT_NONE, ...NOTIFICATION_LISTS, ...ACCOUNT_VARIANTS],
  analyses: ANALYSES_VARIANTS,
  reports: REPORTS_VARIANTS,
  worklist: WORKLIST_VARIANTS,
  emailAgent: EMAIL_AGENT_VARIANTS,
  workspaces: WORKSPACES_VARIANTS,
  admin: ADMIN_VARIANTS,
  approvalReasons: OUTGOING_VARIANTS,
  network: NETWORK_VARIANTS,
  changes: CHANGES_VARIANTS,
  ask: ASK_VARIANTS,
  knowledge: KNOWLEDGE_VARIANTS,
  field: FIELD_VARIANTS,
  managerPages: MANAGER_VARIANTS,
};

export function variantsOf(source: SourceKey): readonly string[] {
  const failing = source === "events" ? [] : ERROR_FIXTURES;
  return [...OWN_VARIANTS[source], ...failing];
}

export const TOOLBAR_SOURCES: readonly SourceKey[] = SOURCE_KEYS;
// The fixture variants each mock source answers to (C1 §6, O1, O3, O4): its own fixtures, then the problem fixtures of its error scenario.
