import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { createVersionPin } from "@/lib/store";

import { bindApproval, bindingState } from "../lib/bound-approval";
import { notesFixtures } from "../mocks/notes.fixtures";
import {
  approveNote,
  rejectNote,
  saveNoteText,
  tickAction,
} from "./issue-actions";
import { createNoteStore } from "./issue-stores";

const fake = vi.hoisted(() => ({
  getNote: vi.fn(),
  updateNote: vi.fn(),
  decide: vi.fn(),
  listNotes: vi.fn(),
}));

vi.mock("../services", () => ({
  notesService: fake,
  issuesService: {},
  cellSeriesService: {},
  episodesService: {},
}));

const note = notesFixtures.waitingForYou;
const approval = { ...note.approval!, content_hash: "hash-seen" };
const shown = { ...note, approval };
const newer = {
  ...shown,
  version: 4,
  approval: { ...approval, content_hash: "hash-newer" },
};
const values = { reasonCode: "cause_wrong", note: "Ring was healthy" };
const timeout = () =>
  appError("unavailable", { cause: "timeout", safeToRetry: true });
const keys = () => fake.decide.mock.calls.map((call) => call[3].idempotencyKey);
const bodies = () => fake.decide.mock.calls.map((call) => call[2]);

async function loadedStore() {
  const store = createNoteStore("ws", note.id);
  await store.getState().load();
  return store;
}

beforeEach(() => {
  vi.resetAllMocks();
  fake.getNote.mockResolvedValue({ data: shown, version: '"3"' });
  fake.decide.mockResolvedValue({});
});

describe("D4's decisions are bound at press (07 §11)", () => {
  it("D4 approve sends the hash seen at press, without an If-Match", async () => {
    const store = await loadedStore();
    const bound = bindApproval(store.getState().resource.data)!;
    fake.getNote.mockResolvedValue({ data: newer, version: '"4"' });
    await store.getState().refresh();
    expect((await approveNote(store, "ws", bound)).ok).toBe(true);
    const [, approvalId, body, options] = fake.decide.mock.calls[0] ?? [];
    expect(approvalId).toBe(approval.id);
    expect(body).toEqual({ decision: "approved", content_hash: "hash-seen" });
    expect(options.idempotencyKey).toEqual(expect.any(String));
    expect(options.ifMatch ?? "").toBe("");
  });

  it("D4 reads a changed hash, a decided note and a replaced approval as not current", () => {
    const bound = bindApproval(shown)!;
    expect(bindingState(shown, bound, "approve")).toBe("current");
    expect(bindingState(newer, bound, "approve")).toBe("changed");
    const decided = { ...shown, state: "approved" as const };
    expect(bindingState(decided, bound, "approve")).toBe("decided");
    const other = { ...shown, approval: { ...approval, id: "another" } };
    expect(bindingState(other, bound, "approve")).toBe("changed");
    const withheld = { ...shown, allowed_actions: [] };
    expect(bindingState(withheld, bound, "approve")).toBe("changed");
    expect(bindApproval({ ...shown, approval: null })).toBeNull();
  });

  it("O7 sends one rejection for two presses and keeps its key on a retry", async () => {
    const store = await loadedStore();
    const bound = bindApproval(shown)!;
    fake.decide.mockRejectedValueOnce(timeout());
    const [first, again] = await Promise.all([
      rejectNote(store, "ws", bound, values),
      rejectNote(store, "ws", bound, values),
    ]);
    expect(first).toBe(again);
    expect(fake.decide).toHaveBeenCalledTimes(1);
    await rejectNote(store, "ws", bound, values);
    expect(keys()[0]).toBe(keys()[1]);
    expect(bodies()[0]).toEqual({
      decision: "rejected",
      content_hash: "hash-seen",
      reason_code: "cause_wrong",
      note: "Ring was healthy",
    });
  });

  it("D4 never reuses a key with another body", async () => {
    const store = await loadedStore();
    const bound = bindApproval(shown)!;
    const next = { ...bound, contentHash: "hash-newer" };
    fake.decide.mockRejectedValue(timeout());
    await rejectNote(store, "ws", bound, values);
    await rejectNote(store, "ws", bound, { ...values, note: "Other words" });
    await rejectNote(store, "ws", next, values);
    await approveNote(store, "ws", bound);
    expect(new Set(keys()).size).toBe(4);
  });
});

describe("D4's edits", () => {
  it("D4 saves with the version opened, then with the reloaded one after a 412", async () => {
    const store = await loadedStore();
    const pin = createVersionPin(store);
    pin.hold();
    fake.getNote.mockResolvedValue({ data: newer, version: '"4"' });
    await store.getState().refresh();
    fake.updateNote.mockRejectedValueOnce(
      appError("conflict", { status: 412 }),
    );
    const outcome = await saveNoteText(store, "ws", "Kept", pin.version());
    expect(outcome.ok).toBe(false);
    await pin.advance();
    fake.updateNote.mockResolvedValueOnce({ data: newer, version: '"5"' });
    const saved = await saveNoteText(store, "ws", "Kept", pin.version());
    expect(saved.ok).toBe(true);
    const sent = fake.updateNote.mock.calls.map((call) => call[3].ifMatch);
    expect(sent).toEqual(['"3"', '"4"']);
    expect(store.getState().resource.version).toBe('"5"');
  });

  it("D4 ticks an action on the latest version with every chosen action", async () => {
    const store = await loadedStore();
    fake.updateNote.mockResolvedValue({ data: shown, version: '"4"' });
    const [first, ...others] = shown.actions;
    await tickAction(store, "ws", first!.id, true);
    const kept = others.filter((item) => item.selected).map((item) => item.id);
    const [, , update, options] = fake.updateNote.mock.calls[0] ?? [];
    expect(update).toEqual({ action_ids: [first!.id, ...kept] });
    expect(options.ifMatch).toBe('"3"');
  });
});
// Unit tests of D4's writes: decisions bound at press with a key per body, edits pinned to the version opened, and ticks.
