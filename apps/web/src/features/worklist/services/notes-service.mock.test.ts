import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { AppError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent, playedMockEvents } from "@/lib/realtime/mocks";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import { resetMockWorklist } from "../mocks/mock-note-memory";
import { issuesService } from "./issues-service.mock";
import { notesService } from "./notes-service.mock";

const WS = NORTH.id;
const NOTE = "019a8c41-7b22-7c33-8d44-9e55af66b701";
const ISSUE = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const ELSEWHERE = "019a8c41-0000-7000-8000-000000000000";

let presses = 0;
const write = (ifMatch: string | null = null) => ({
  ifMatch,
  idempotencyKey: `press-${(presses += 1)}`,
});

const shown = async () => {
  const { data, version } = await notesService.getNote(WS, NOTE);
  return { note: data, version, approval: data.approval! };
};

const refused = (call: Promise<unknown>): Promise<AppError> =>
  call.then(
    () => Promise.reject(new Error("the call was not refused")),
    (error: AppError) => error,
  );

const approve = (hash: string) =>
  ({ decision: "approved", content_hash: hash }) as const;

const choose = (worklist: string) =>
  setMockControls({ variants: { worklist } });

beforeEach(() => resetMockWorklist());
afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  resetMockWorklist();
});

describe("the notes mock answers as the contract (07 §11)", () => {
  it("answers 404 for another workspace's reads, writes and lists", async () => {
    const { approval } = await shown();
    const calls = [
      notesService.getNote(SOUTH.id, NOTE),
      notesService.updateNote(SOUTH.id, NOTE, { text: "x" }, write('"3"')),
      notesService.listNotes(SOUTH.id, { runId: RUN, limit: 6 }),
      notesService.decide(
        SOUTH.id,
        approval.id,
        approve(approval.content_hash),
        write(),
      ),
      issuesService.getIssue(SOUTH.id, ISSUE),
      issuesService.listIssues(SOUTH.id, { runId: RUN, limit: 8 }),
    ];
    for (const call of calls) expect((await refused(call)).status).toBe(404);
    expect((await shown()).note.state).toBe("waiting");
  });

  it("answers 404 for a note or an approval it does not hold", async () => {
    const { approval } = await shown();
    const body = approve(approval.content_hash);
    for (const call of [
      notesService.getNote(WS, ELSEWHERE),
      notesService.updateNote(WS, ELSEWHERE, { text: "x" }, write('"1"')),
      notesService.decide(WS, ELSEWHERE, body, write()),
    ])
      expect((await refused(call)).status).toBe(404);
  });

  it("asks for If-Match, refuses an old one with 412, and renews the hash on an edit", async () => {
    const before = await shown();
    const edit = { text: "Written again by a person." };
    const bare = notesService.updateNote(WS, NOTE, edit, write());
    expect((await refused(bare)).status).toBe(428);
    await notesService.updateNote(WS, NOTE, edit, write(before.version));
    const after = await shown();
    expect(after.version).not.toBe(before.version);
    expect(after.approval.content_hash).not.toBe(before.approval.content_hash);
    const stale = notesService.updateNote(
      WS,
      NOTE,
      edit,
      write(before.version),
    );
    expect((await refused(stale)).status).toBe(412);
  });

  it("refuses a decision on an old hash with 412, then takes the new one", async () => {
    const before = await shown();
    const edit = { text: "Written again by a person." };
    await notesService.updateNote(WS, NOTE, edit, write(before.version));
    const old = approve(before.approval.content_hash);
    const stale = notesService.decide(WS, before.approval.id, old, write());
    expect((await refused(stale)).status).toBe(412);
    const after = await shown();
    const fresh = approve(after.approval.content_hash);
    await notesService.decide(WS, after.approval.id, fresh, write());
    expect((await shown()).note.state).toBe("approved");
  });

  it("answers 409 for a decided note and 403 for a role that can't decide", async () => {
    const { approval } = await shown();
    const body = approve(approval.content_hash);
    setMockControls({ rolePreset: "engineer" });
    const denied = notesService.decide(WS, approval.id, body, write());
    expect((await refused(denied)).kind).toBe("permission");
    setMockControls(DEFAULT_CONTROLS);
    await notesService.decide(WS, approval.id, body, write());
    const again = notesService.decide(WS, approval.id, body, write());
    expect((await refused(again)).status).toBe(409);
  });

  it("replays a key's answer and refuses the key with another body", async () => {
    const { approval } = await shown();
    const options = write();
    const body = approve(approval.content_hash);
    const first = await notesService.decide(WS, approval.id, body, options);
    const replay = await notesService.decide(WS, approval.id, body, options);
    expect(replay).toEqual(first);
    const other = { ...body, content_hash: "another" };
    const reused = notesService.decide(WS, approval.id, other, options);
    expect((await refused(reused)).status).toBe(422);
  });

  it("shows another person's change once, so a 412 can recover", async () => {
    choose("noteChanged");
    const before = await shown();
    const body = approve(before.approval.content_hash);
    const first = notesService.decide(WS, before.approval.id, body, write());
    expect((await refused(first)).status).toBe(412);
    const { approval } = await shown();
    const fresh = approve(approval.content_hash);
    await notesService.decide(WS, approval.id, fresh, write());
    expect((await shown()).note.state).toBe("approved");
  });
});

describe("a note's decision reaches the lists and back", () => {
  const listed = () =>
    notesService.listNotes(WS, { runId: RUN, state: "waiting", limit: 200 });
  const row = async () =>
    (await issuesService.listIssues(WS, { runId: RUN, limit: 8 })).data[0];

  it("raises approval.decided and leaves E6's waiting notes", async () => {
    const { approval } = await shown();
    const body = approve(approval.content_hash);
    const before = playedMockEvents("approval.decided").length;
    const waiting = (await listed()).data.length;
    await notesService.decide(WS, approval.id, body, write());
    const event = playedMockEvents("approval.decided")[before];
    expect(event).toMatchObject({
      resource_type: "approval",
      resource_id: approval.id,
    });
    expect((await listed()).data).toHaveLength(waiting - 1);
    expect((await row())?.note?.state).toBe("approved");
  });

  it("follows a decision another screen raised", async () => {
    const { approval } = await shown();
    emitMockLiveEvent({
      type: "approval.decided",
      resource_type: "approval",
      resource_id: approval.id,
      version: "rejected:cause_wrong",
    });
    const { note } = await shown();
    expect(note.state).toBe("rejected");
    expect(note.approval?.reason_label).toBe("cause is wrong");
    expect((await row())?.note?.state).toBe("rejected");
  });
});
// Unit tests of the notes mock: 404, 409, 412, 428, 403 and key replay as the contract, the workspace check, and decisions in lists.
