import type { AuditChain, AuditCheckAccepted } from "../schemas/audit-schema";
import { AUDIT_MEMBER_ID } from "./audit-hashes";

const VERIFY_REASON = "Workspace admins can check the chain";

const unbroken: AuditChain = {
  first_seq: 1,
  last_seq: 48236,
  retention_years: 7,
  prompt_retention_days: 90,
  archived_years: [],
  last_check: {
    at: "2026-11-17T15:05:00Z",
    by: { id: AUDIT_MEMBER_ID, name: "Muhammad Aziz" },
    result: "unbroken",
    events_checked: 48190,
    broken_at_seq: null,
  },
  check_running: false,
  last_failure: null,
  allowed_actions: ["verify"],
  withheld_actions: [],
};

export const auditChainFixtures = {
  unbroken,
  notChecked: { ...unbroken, last_check: null },
  checking: { ...unbroken, check_running: true },
  broken: {
    ...unbroken,
    last_check: {
      at: "2026-11-18T05:20:00Z",
      by: null,
      result: "broken",
      events_checked: 48117,
      broken_at_seq: 48117,
    },
  },
  archived: { ...unbroken, archived_years: [2019, 2020] },
  failed: {
    ...unbroken,
    last_failure: {
      at: "2026-11-18T05:42:00Z",
      trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
    },
  },
  empty: {
    ...unbroken,
    first_seq: null,
    last_seq: null,
    last_check: null,
  },
  checkAccepted: { job: { id: "1907" } } satisfies AuditCheckAccepted,
} satisfies Record<string, AuditChain | AuditCheckAccepted>;

export function withheldVerify(chain: AuditChain): AuditChain {
  return {
    ...chain,
    allowed_actions: [],
    withheld_actions: [
      {
        action: "verify",
        code: "missing_capability",
        reason: VERIFY_REASON,
        required_roles: ["Workspace admin"],
      },
    ],
  };
}
// Mock only: J14's chain card (J14 §6): unbroken, not checked, checking, broken at 48,117, archived years, a failed check, and no event.
