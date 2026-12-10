import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import { regulatorDesk } from "../mocks/reply-regulator";
import { plainTextOf } from "../lib/plain-text";
import { replySchema } from "../schemas/reply-schema";
import { repliesService, resetMockReplies } from "./replies-service.mock";

const ID = regulatorDesk.id;
const APPROVAL = regulatorDesk.approval?.id ?? "";
const HASH = regulatorDesk.approval?.content_hash ?? "";
const UNKNOWN = "019a8dff-0000-7000-8000-000000000000";
const TEXT = plainTextOf(regulatorDesk.draft.body);

const status = (code: number) => expect.objectContaining({ status: code });

const read = (workspaceId = NORTH.id, id = ID) =>
  repliesService.getReply(workspaceId, id);

const edit = (body: string, ifMatch: string | null = '"1"', at = NORTH.id) =>
  repliesService.updateReply(at, ID, body, {
    idempotencyKey: crypto.randomUUID(),
    ifMatch,
  });

const decide = (
  hash = HASH,
  key: string = crypto.randomUUID(),
  at = NORTH.id,
) =>
  repliesService.decide(
    at,
    APPROVAL,
    { decision: "approved", content_hash: hash },
    { idempotencyKey: key, ifMatch: null },
  );

function controls(next: Partial<MockControls> = {}) {
  resetMockReplies();
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id, ...next });
}

describe("the mock replies answer as the contract says", () => {
  beforeEach(() => controls({ release: "v1" }));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("keeps North's reply out of another workspace: 404 to read, edit or decide it there", async () => {
    expect((await read()).reply.id).toBe(ID);
    for (const workspaceId of [SOUTH.id, UNKNOWN]) {
      await expect(read(workspaceId)).rejects.toEqual(status(404));
      await expect(edit(TEXT, '"1"', workspaceId)).rejects.toEqual(status(404));
      await expect(decide(HASH, undefined, workspaceId)).rejects.toEqual(
        status(404),
      );
    }
  });

  it("decides a waiting reply once: a second decision is 409", async () => {
    await decide();
    expect((await read()).reply.approval?.status).toBe("decided");
    await expect(decide()).rejects.toEqual(status(409));
  });

  it("refuses a hash that is not the waiting version's: 412, and nothing is decided", async () => {
    const { reply } = await edit(TEXT);
    await expect(decide(HASH)).rejects.toEqual(status(412));
    expect((await read()).reply.approval?.status).toBe("pending");
    await decide(reply.approval?.content_hash);
    expect((await read()).reply.approval?.status).toBe("decided");
  });

  it("replays an answer for its key, and refuses the key with another body: 422", async () => {
    const key = crypto.randomUUID();
    await decide(HASH, key);
    await expect(decide(HASH, key)).resolves.toBeUndefined();
    await expect(decide("sha256:0f0f", key)).rejects.toEqual(status(422));
  });

  it("honours the role preset: what it allows, what waits for it, and 403 to decide or edit", async () => {
    const answers: Record<string, unknown> = {};
    for (const rolePreset of ["manager", "reviewer", "engineer"]) {
      controls({ release: "v1", rolePreset });
      const { reply } = await read();
      answers[rolePreset] = [
        reply.allowed_actions,
        reply.approval?.waiting_for_you,
      ];
    }
    expect(answers).toEqual({
      manager: [["approve", "reject", "edit"], true],
      reviewer: [["edit"], false],
      engineer: [[], false],
    });
    await expect(decide()).rejects.toEqual(status(403));
    await expect(edit(TEXT)).rejects.toEqual(status(403));
  });

  it("saves an edit only over the version it names: 412 for another, 428 for none, and 422 for no text or too much", async () => {
    await expect(edit(TEXT, '"2"')).rejects.toEqual(status(412));
    await expect(edit(TEXT, null)).rejects.toEqual(status(428));
    await expect(edit("  ")).rejects.toEqual(status(422));
    await expect(edit("a".repeat(16001))).rejects.toEqual(status(422));
    const { reply, version } = await edit(TEXT);
    expect(version).toBe('"2"');
    expect(reply.approval?.content_hash).not.toBe(HASH);
    expect(reply.steps.map(({ kind }) => kind)).toContain("edited");
    expect(replySchema.safeParse(reply).success).toBe(true);
  });

  it("runs the number check again on an edit, withholding Approve while a figure mismatches", async () => {
    const same = await edit(TEXT);
    expect(same.reply.draft.number_check).toEqual({
      matched: 6,
      total: 6,
      mismatches: [],
    });
    const wrong = await edit(TEXT.replace("0.62%", "0.10%"), '"2"');
    expect(wrong.reply.draft.number_check).toEqual({
      matched: 5,
      total: 6,
      mismatches: [{ figure: "0.10%", source_value: "0.62%" }],
    });
    expect(wrong.reply.allowed_actions).toEqual(["reject", "edit"]);
    expect(wrong.reply.withheld_actions[0]).toMatchObject({
      action: "approve",
      code: "figure_held",
    });
    const hash = wrong.reply.approval?.content_hash;
    await expect(decide(hash)).rejects.toEqual(status(403));
    expect(replySchema.safeParse(wrong.reply).success).toBe(true);
  });

  it("follows a decision made on E7 before the reply was read", async () => {
    emitMockLiveEvent({
      type: "approval.decided",
      resource_type: "approval",
      resource_id: APPROVAL,
      version: "rejected:needs_person",
    });
    expect((await read()).reply.approval).toMatchObject({
      status: "decided",
      decision: "rejected",
    });
  });
});
// Unit tests of the mock's reads and writes against the contract (07 §7, §11): 404, 409, 412, 422, 403, replay, role and number check.
