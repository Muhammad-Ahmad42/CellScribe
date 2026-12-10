import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { AuditChain, AuditEntry } from "../schemas/audit-schema";
import { auditChainFixtures, withheldVerify } from "./audit-chain.fixtures";
import { AUDIT_LAST_SEQ, entryIdOf } from "./audit-hashes";
import { failAudit } from "./audit-problems";
import { subscribeAdminMock } from "./service-health-subscribe";

export const MOCK_CHECK_MS = 2000;
const SOURCE = "admin";

type Finished = Pick<AuditChain, "last_check" | "last_failure">;

const state = {
  running: false,
  finished: null as Finished | null,
  exported: [] as AuditEntry[],
  timer: null as ReturnType<typeof setTimeout> | null,
};
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

export function resetAuditMock() {
  if (state.timer) clearTimeout(state.timer);
  Object.assign(state, { running: false, finished: null, timer: null });
  state.exported = [];
}

export function subscribeAuditMock(listener: () => void) {
  listeners.add(listener);
  const off = subscribeAdminMock(listener);
  return () => {
    listeners.delete(listener);
    off();
  };
}

const baseChain = (variant: string | null): AuditChain => {
  const chosen = variant?.startsWith("auditChain") ? variant : null;
  if (variant === "auditCheckFailed") return auditChainFixtures.failed;
  if (chosen === "auditChainNotChecked") return auditChainFixtures.notChecked;
  if (chosen === "auditChainChecking") return auditChainFixtures.checking;
  if (chosen === "auditChainBroken") return auditChainFixtures.broken;
  if (chosen === "auditChainArchived") return auditChainFixtures.archived;
  return auditChainFixtures.unbroken;
};

export function mockChain(workspaceId: string): AuditChain {
  const variant = variantFor(SOURCE);
  if (variant === "auditChainFails") failAudit("timeout");
  const chain = structuredClone(baseChain(variant));
  if (state.finished) Object.assign(chain, state.finished);
  if (state.running) chain.check_running = true;
  chain.last_seq = (chain.last_seq ?? AUDIT_LAST_SEQ) + state.exported.length;
  const may = mockMember(workspaceId)?.can("audit.verify") ?? false;
  return may ? chain : withheldVerify(chain);
}

function finishedBy(workspaceId: string, variant: string | null): Finished {
  const at = new Date(now()).toISOString();
  if (variant === "auditCheckEndsFailed") {
    const trace_id = "9e1b3d5f7a9c0e2b4d6f8a1c3e5a7b9d";
    const { last_check } = baseChain(variant);
    return { last_check, last_failure: { at, trace_id } };
  }
  const member = mockMember(workspaceId);
  const by = member ? { id: member.userId, name: member.userName } : null;
  const broken = variant === "auditCheckEndsBroken";
  const last_check = {
    ...{ at, by, events_checked: AUDIT_LAST_SEQ + state.exported.length },
    result: broken ? ("broken" as const) : ("unbroken" as const),
    broken_at_seq: broken ? 48117 : null,
  };
  return { last_check, last_failure: null };
}

function finish(workspaceId: string, variant: string | null) {
  state.running = false;
  state.finished = finishedBy(workspaceId, variant);
  notify();
}

export function startMockCheck(workspaceId: string) {
  const variant = variantFor(SOURCE);
  if (variant === "auditCheckTimeout") failAudit("timeout");
  if (variant === "auditCheckRateLimited") failAudit("checkRateLimited");
  if (variant === "auditCheckForbidden") failAudit("forbidden");
  if (variant === "auditCheckRunning" || state.running)
    failAudit("checkRunning");
  state.running = true;
  state.timer = setTimeout(() => finish(workspaceId, variant), MOCK_CHECK_MS);
  return { job: { id: "1907" } };
}

export function exportedEvents(): readonly AuditEntry[] {
  return state.exported;
}

export function addExportEvent(workspaceId: string) {
  const member = mockMember(workspaceId);
  const seq = AUDIT_LAST_SEQ + state.exported.length + 1;
  state.exported = [
    {
      id: entryIdOf(seq),
      at: new Date(now()).toISOString(),
      label: "Exported the audit log",
      seq,
      actor: {
        kind: "person",
        id: member?.userId ?? null,
        label: member?.userName ?? "CellScribe",
        team_label: null,
      },
      kind: "admin",
      target: null,
    },
    ...state.exported,
  ];
}
// Mock only: J14's chain check (it ends after two seconds, as its variant says) and the export's own events, kept for this page load.
