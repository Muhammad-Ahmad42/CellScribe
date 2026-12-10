import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  noteOnNr04122 as note,
  regulatorDeskReply as external,
} from "../mocks/approval-items";
import type { Approval, ApprovalDecision } from "../schemas/approval-schema";
import { approvalsService, resetMockApprovals } from "./approvals-service.mock";

const UNKNOWN = "019a8dff-0000-7000-8000-000000000000";
const CARE_LEADS = "019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23";
const waiting = {
  view: "waiting_for_you",
  type: null,
  limit: 50,
  cursor: null,
} as const;

const approval = (item: Approval): ApprovalDecision => ({
  decision: "approved",
  content_hash: item.content_hash,
});

const decide = (
  id: string,
  body: ApprovalDecision,
  key: string = crypto.randomUUID(),
  workspaceId = NORTH.id,
) =>
  approvalsService.decide(workspaceId, id, body, {
    idempotencyKey: key,
    ifMatch: null,
  });

function controls(next: Partial<MockControls> = {}) {
  resetMockApprovals();
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id, ...next });
}

const status = (code: number) => expect.objectContaining({ status: code });

describe("the mock approvals answer as the contract says", () => {
  beforeEach(() => controls());
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("decides a pending item once: a second decision is 409", async () => {
    const decided = await decide(note.id, approval(note));
    expect(decided).toMatchObject({ status: "decided", decision: "approved" });
    await expect(decide(note.id, approval(note))).rejects.toEqual(status(409));
  });

  it("refuses a hash that is not the waiting version's: 412, and nothing is decided", async () => {
    emitMockLiveEvent({
      type: "approval.requested",
      resource_type: "approval",
      resource_id: note.id,
      version: "sha256:0f0f",
    });
    await expect(decide(note.id, approval(note))).rejects.toEqual(status(412));
    const body = { ...approval(note), content_hash: "sha256:0f0f" };
    expect(await decide(note.id, body)).toMatchObject({ status: "decided" });
  });

  it("does not know an approval that is not there: 404", async () => {
    await expect(decide(UNKNOWN, approval(note))).rejects.toEqual(status(404));
  });

  it("refuses an item that waits for someone else, or that the role may not decide: 403 or 404", async () => {
    await expect(decide(CARE_LEADS, approval(note))).rejects.toEqual(
      status(403),
    );
    controls({ rolePreset: "reviewer" });
    await expect(decide(external.id, approval(external))).rejects.toEqual(
      status(404),
    );
  });

  it("replays an answer for its key, and refuses the key with another body: 422", async () => {
    const key = crypto.randomUUID();
    const first = await decide(note.id, approval(note), key);
    expect(await decide(note.id, approval(note), key)).toEqual(first);
    const other = { ...approval(note), content_hash: "sha256:0f0f" };
    await expect(decide(note.id, other, key)).rejects.toEqual(status(422));
  });

  it("keeps one workspace's items out of another, and a workspace not theirs is 404", async () => {
    const north = await approvalsService.list(NORTH.id, waiting);
    const south = await approvalsService.list(SOUTH.id, waiting);
    expect(north.data).toHaveLength(3);
    expect(south.data).toEqual([]);
    expect(await approvalsService.getWaitingCount(SOUTH.id)).toEqual({
      count: 0,
    });
    await expect(
      decide(note.id, approval(note), undefined, SOUTH.id),
    ).rejects.toEqual(status(404));
    await expect(approvalsService.list(UNKNOWN, waiting)).rejects.toEqual(
      status(404),
    );
  });

  it("honours the role preset: what waits for a reviewer, a workspace admin and an engineer", async () => {
    const counts: Record<string, number> = {};
    for (const rolePreset of ["reviewer", "workspace_admin", "engineer"]) {
      controls({ rolePreset });
      const page = await approvalsService.list(NORTH.id, waiting);
      counts[rolePreset] = page.data.length;
    }
    expect(counts).toEqual({ reviewer: 1, workspace_admin: 0, engineer: 0 });
  });
});
// Unit tests of the mock's decisions and reads against the contract (07 §7, §11): 404, 409, 412, 403, replay, workspace and role.
