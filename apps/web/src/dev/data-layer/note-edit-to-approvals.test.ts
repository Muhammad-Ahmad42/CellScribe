import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resetMockApprovals } from "@/features/approvals/mocks/approvals-mock-state";
import { approvalsService } from "@/features/approvals/services/approvals-service.mock";
import { resetMockWorklist } from "@/features/worklist/mocks/mock-note-memory";
import { notesService } from "@/features/worklist/services/notes-service.mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

const WS = NORTH.id;
const NOTE = "019a8c41-7b22-7c33-8d44-9e55af66b701";
const WAITING = {
  view: "waiting_for_you",
  type: null,
  limit: 50,
  cursor: null,
} as const;

const options = (ifMatch: string | null = null) => ({
  ifMatch,
  idempotencyKey: crypto.randomUUID(),
});

const onD4 = async () => {
  const { data, version } = await notesService.getNote(WS, NOTE);
  return { state: data.state, version, approval: data.approval! };
};

const onE7 = async () => (await approvalsService.list(WS, WAITING)).data;

const decideOnE7 = (id: string, content_hash: string) =>
  approvalsService.decide(
    WS,
    id,
    { decision: "approved", content_hash },
    options(),
  );

describe("a note edited on D4 and decided on E7", () => {
  beforeEach(() => {
    resetMockWorklist();
    resetMockApprovals();
    setMockControls({ ...DEFAULT_CONTROLS, workspaceId: WS });
  });
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("gives E7's item the edited note's hash, refuses the old one, and D4 shows the decision", async () => {
    const before = await onD4();
    const listed = (await onE7()).length;
    const text = { text: "Written again by a person." };
    await notesService.updateNote(WS, NOTE, text, options(before.version));
    const after = await onD4();
    const items = await onE7();
    const item = items.find(({ id }) => id === after.approval.id);
    expect(items).toHaveLength(listed);
    expect(after.approval.content_hash).not.toBe(before.approval.content_hash);
    expect(item?.content_hash).toBe(after.approval.content_hash);
    await expect(
      decideOnE7(after.approval.id, before.approval.content_hash),
    ).rejects.toMatchObject({ status: 412 });
    await decideOnE7(after.approval.id, item!.content_hash);
    expect((await onD4()).state).toBe("approved");
  });

  it("gives E7's item the new hash after a tick too", async () => {
    const before = await onD4();
    const change = { action_ids: [] };
    await notesService.updateNote(WS, NOTE, change, options(before.version));
    const { approval } = await onD4();
    const item = (await onE7()).find(({ id }) => id === approval.id);
    expect(item?.content_hash).toBe(approval.content_hash);
  });
});
// Unit tests across two mocks: a note edited on D4 carries its new hash to E7, whose decision shows on D4.
