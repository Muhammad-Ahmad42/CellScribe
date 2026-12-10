import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { REPLY_SOURCE } from "./reply-problems";

export const AGENT_SETTINGS_SOURCE = REPLY_SOURCE;

export const agentSettingsProblems = {
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "These settings changed since you opened them",
    traceId: "5e7a9c1b3d5f4a6c8e0b2d4f6a8c0e1b",
  }),
  mfaRequired: appError("permission", {
    status: 403,
    type: "/problems/mfa-required",
    title: "A fresh two-step check is needed",
    traceId: "6f8b0d2e4a6c4b8d0f2a4c6e8b0d2f3a",
  }),
  senderAlreadyAllowed: appError("conflict", {
    status: 409,
    type: "/problems/sender-already-allowed",
    title: "That sender is already on the allowlist",
    fields: { pattern: ["That sender is already on the allowlist."] },
  }),
  approverNotAllowed: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "A person can't approve this kind of item",
    fields: { "rows.2.user_ids.0": ["Not allowed to decide this type."] },
  }),
  notFound: appError("not_found", {
    status: 404,
    type: "/problems/not-found",
    title: "That sender is no longer on the allowlist",
  }),
  forbidden: appError("permission", {
    status: 403,
    title: "Not allowed",
    detail: "Changing email agent settings needs the Workspace admin role.",
    traceId: "0d2f4a6c8e1b3d5f7a9c0e2b4d6f8a1c",
    requiredRoles: ["Workspace admin"],
  }),
};

const SAVE_FAILURES = {
  agentSettingsSaveError: problemFixtures.unavailable,
  agentSettingsSaveTimeout: problemFixtures.timeout,
  agentSettingsSaveRateLimited: problemFixtures.rateLimited,
  agentSettingsSaveForbidden: agentSettingsProblems.forbidden,
} as const;

const READ_FAILURES: Readonly<Record<string, string>> = {
  agentSettingsReadFails: "agent",
  approversReadFails: "approvers",
  senderAllowlistReadFails: "allowlist",
  fileRulesReadFails: "fileRules",
};

export const variant = () => variantFor(AGENT_SETTINGS_SOURCE) ?? "";

const changed = new Set<string>();

export function failSave(part: string): void {
  const failure = SAVE_FAILURES[variant() as keyof typeof SAVE_FAILURES];
  if (failure) throw structuredClone(failure);
  if (variant() !== "agentSettingsChanged" || changed.has(part)) return;
  changed.add(part);
  throw structuredClone(agentSettingsProblems.contentChanged);
}

export const resetChanged = () => changed.clear();

export function failRead(part: string): void {
  if (READ_FAILURES[variant()] === part) {
    throw structuredClone(problemFixtures.timeout);
  }
}
// Mock only: J10's problems (412, 403 mfa-required, 409, 422, 403) and the write or read each switcher variant forces to fail.
