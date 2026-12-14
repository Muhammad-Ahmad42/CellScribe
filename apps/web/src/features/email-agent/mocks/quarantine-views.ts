import type { Capability } from "@/config/capabilities";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import type { MockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import { isUnscanned, NOT_SCANNED_CODE } from "./quarantine-scan";

export type HeldAction = "release" | "delete" | "allow_sender";
export type Released = { by: { id: string; name: string }; at: string };

export const CAPABILITY: Record<HeldAction, Capability> = {
  release: "quarantine.release",
  delete: "quarantine.delete",
  allow_sender: "agent_settings.manage",
};

const ACTIONS: readonly HeldAction[] = ["release", "delete", "allow_sender"];
const REFUSALS: readonly string[] = ["infected_attachment", NOT_SCANNED_CODE];

const VERB: Record<HeldAction, string> = {
  release: "release held emails",
  delete: "delete held emails",
  allow_sender: "change the allowlist",
};

export const ELSEWHERE: Released = {
  by: { id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a77", name: "Ali Example" },
  at: "2026-11-18T05:31:00Z",
};

function withheld(action: HeldAction): QuarantinedEmail["withheld_actions"] {
  const roles = CAPABILITY_GRANTS[CAPABILITY[action]].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `${roles.join(" and ")}s can ${VERB[action]}.`;
  return [
    { action, code: "missing_capability", reason, required_roles: roles },
  ];
}

export function asSeenBy(
  email: QuarantinedEmail,
  who: MockMember,
  allowed: boolean,
): QuarantinedEmail {
  const sender_allowed = email.sender_allowed || allowed;
  const refused = email.reasons.includes("infected") || isUnscanned(email);
  const offered = ACTIONS.filter((action) =>
    action === "release"
      ? !refused
      : action !== "allow_sender" || !sender_allowed,
  );
  const can = (action: HeldAction) => who.can(CAPABILITY[action]);
  const refusals = email.withheld_actions.filter(({ code }) =>
    REFUSALS.includes(code),
  );
  return {
    ...email,
    sender_allowed,
    body_text: who.can("quarantine.release") ? email.body_text : null,
    allowed_actions: offered.filter(can),
    withheld_actions: [
      ...offered.filter((action) => !can(action)).flatMap(withheld),
      ...refusals,
    ],
  };
}

export function releasedView(
  email: QuarantinedEmail,
  done: Released,
): QuarantinedEmail {
  return {
    ...email,
    status: "released",
    released_by: done.by,
    released_at: done.at,
    allowed_actions: [],
    withheld_actions: [],
  };
}
// Mock only: a held email as one role sees it, with its actions and the reasons for those withheld, and as a released one.
