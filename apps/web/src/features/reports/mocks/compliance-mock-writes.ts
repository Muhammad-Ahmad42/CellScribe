import { offerMockApproval } from "@/lib/approvals/mocks/requested-approvals";
import { now } from "@/lib/clock";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type {
  CompliancePack,
  CoverNote,
  PackApproval,
  PackDecision,
} from "../schemas/compliance-pack-schema";
import {
  approvalFor,
  decidedPack,
  noteSaved,
  waitingNote,
} from "./compliance-mock-steps";
import {
  memberIn,
  mockPacks,
  packProblem,
  packVariant,
  storedPack,
} from "./compliance-mock-state";

const kept = createMockIdempotency<unknown>();
const stamp = () => new Date(now()).toISOString();

const changed = () =>
  packProblem(412, "/problems/content-changed", "Content changed");

function refusal(variant: string) {
  if (packVariant() === variant) throw structuredClone(problemFixtures.timeout);
}

export function mockSaveNote(
  workspaceId: string,
  packId: string,
  text: string,
  ifMatch: string | null,
): CoverNote {
  const member = memberIn(workspaceId);
  const pack = storedPack(packId);
  const note = pack.cover_note;
  if (!note) throw packProblem(409, "/problems/conflict", "No cover note");
  if (packVariant() === "packSaveChanged" || ifMatch !== `"${note.version}"`)
    throw changed();
  if (!text.trim())
    throw appError("validation", {
      status: 422,
      title: "Validation",
      fields: { text: ["Write the cover note before you save it."] },
    });
  const saved = noteSaved(note, text, member.userName, member.userId);
  pack.cover_note = saved;
  pack.content_hash = `sha256:${crypto.randomUUID().replaceAll("-", "")}`;
  return structuredClone(saved);
}

function offer(pack: CompliancePack, approval: PackApproval) {
  offerMockApproval({
    id: approval.id,
    subject_type: "compliance_pack",
    title: pack.label,
    label: pack.label.split(" · ")[0]?.toLocaleLowerCase() ?? pack.label,
    requested_at: approval.requested_at,
    why: "Compliance packs: a manager approves before release",
    approver_label: pack.approver_label ?? "A manager",
    target: {
      nav_id: "reports.compliancePacks",
      params: { workspaceId: NORTH.id },
      query: { pack: pack.id, from: "approvals" },
    },
    content_hash: pack.content_hash,
    detail: `${pack.table_count} tables`,
  });
}

export function mockSubmit(
  workspaceId: string,
  packId: string,
  hash: string,
  key: string,
): PackApproval {
  memberIn(workspaceId);
  refusal("packSubmitTimeout");
  const pack = storedPack(packId);
  if (packVariant() === "packSubmitTaken" || pack.state === "waiting")
    throw packProblem(409, "/problems/already-sent-for-approval", "Waiting");
  if (hash !== pack.content_hash) throw changed();
  return kept.run(key, hash, () => {
    const approval = approvalFor(pack, stamp());
    const cover_note = waitingNote(pack.cover_note);
    const allowed_actions: CompliancePack["allowed_actions"] = [
      "approve",
      "reject",
    ];
    Object.assign(pack, {
      state: "waiting",
      approval,
      cover_note,
      allowed_actions,
    });
    offer(pack, approval);
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: approval.id,
      version: pack.content_hash,
    });
    return structuredClone(approval);
  }) as PackApproval;
}

export function mockDecide(
  workspaceId: string,
  approvalId: string,
  body: PackDecision,
): void {
  const member = memberIn(workspaceId);
  const pack = [...mockPacks().packs.values()].find(
    (each) => each.approval?.id === approvalId,
  );
  if (!pack) throw packProblem(404, "/problems/not-found", "Not found");
  if (packVariant() === "packDecisionTaken" || pack.state !== "waiting")
    throw packProblem(409, "/problems/approval-already-decided", "Decided");
  if (
    packVariant() === "packDecisionChanged" ||
    body.content_hash !== pack.content_hash
  )
    throw changed();
  Object.assign(pack, decidedPack(pack, body, member, stamp()));
  const event = { resource_type: "approval", resource_id: approvalId };
  emitMockLiveEvent({ type: "approval.decided", ...event, version: null });
  if (body.decision === "approved")
    emitMockLiveEvent({
      type: "report.sent",
      resource_type: "report",
      resource_id: pack.id,
      version: null,
    });
}

export const resetMockPackWrites = () => kept.reset();
// Mock only: G3's writes on the in-memory packs: the cover note's save with If-Match, the send for approval and the decision.
