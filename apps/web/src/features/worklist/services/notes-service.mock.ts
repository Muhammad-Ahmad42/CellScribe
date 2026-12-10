import { onMockControlsChanged, problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { Approval, ApprovalDecision, Note } from "../lib/worklist-types";
import { noteForRole } from "../mocks/mock-access";
import { notePage } from "../mocks/mock-lists";
import { changeElsewhereOnce, noteMemory } from "../mocks/mock-note-memory";
import { approvalOf, decided, edited } from "../mocks/mock-note-writes";
import { failIf, failWith, read, variant } from "../mocks/mock-reads";
import { notesFixtures } from "../mocks/notes.fixtures";
import {
  DECISION_PROBLEMS,
  worklistProblems,
} from "../mocks/worklist-problems";
import { NOTE_TEXT_MAX } from "../schemas/note-edit-schema";
import type { NotesService, Versioned } from "./notes-service";

const updates = createMockIdempotency<Versioned<Note>>();
const decisions = createMockIdempotency<Approval>();

const etagOf = (note: Note) => `"${note.version}"`;

function versioned(note: Note): Versioned<Note> {
  const shown = noteForRole(note, {
    superseded: variant() === "issueSuperseded",
    refused: noteMemory.refused(),
  });
  return { data: structuredClone(shown), version: etagOf(note) };
}

function current(noteId: string): Note {
  return noteMemory.read(noteId) ?? failWith(worklistProblems.notFound);
}

function raiseRequest({ approval }: Note) {
  if (approval?.status !== "pending") return;
  emitMockLiveEvent({
    type: "approval.requested",
    resource_type: "approval",
    resource_id: approval.id,
    version: approval.content_hash,
  });
}

function update(
  noteId: string,
  change: Parameters<NotesService["updateNote"]>[2],
  ifMatch: string | null,
) {
  if (change.action_ids) failIf("tickFails");
  failIf("noteSaveRefused", worklistProblems.textRequired);
  const held = current(noteId);
  const note =
    variant() === "noteSaveConflict" ? changeElsewhereOnce(held) : held;
  if (!ifMatch) failWith(worklistProblems.ifMatchRequired);
  if (ifMatch !== etagOf(note)) failWith(worklistProblems.contentChanged);
  if (change.text?.trim() === "") failWith(worklistProblems.textRequired);
  if ((change.text?.length ?? 0) > NOTE_TEXT_MAX) {
    failWith(worklistProblems.textTooLong);
  }
  const kept = noteMemory.keep(edited(note, change));
  raiseRequest(kept);
  return versioned(kept);
}

function decide(approvalId: string, decision: ApprovalDecision) {
  const chosen = variant();
  const forced = chosen && DECISION_PROBLEMS[chosen];
  if (forced?.kind === "permission") noteMemory.refuse();
  if (forced) failWith(forced);
  const held = noteMemory.byApproval(approvalId);
  if (!held) return failWith(worklistProblems.notFound);
  const note = chosen === "noteChanged" ? changeElsewhereOnce(held) : held;
  const action = decision.decision === "rejected" ? "reject" : "approve";
  const { data: shown } = versioned(note);
  const { status, content_hash: hash } = note.approval ?? {};
  if (status !== "pending") failWith(worklistProblems.approvalAlreadyDecided);
  if (!shown.allowed_actions.includes(action)) {
    failWith(problemFixtures.forbidden);
  }
  if (hash !== decision.content_hash) failWith(worklistProblems.contentChanged);
  const kept = noteMemory.keep(decided(note, decision));
  const code =
    decision.decision === "rejected" ? `:${decision.reason_code}` : "";
  emitMockLiveEvent({
    type: "approval.decided",
    resource_type: "approval",
    resource_id: approvalId,
    version: `${decision.decision}${code}`,
  });
  return approvalOf(kept);
}

function notes(query: Parameters<NotesService["listNotes"]>[1]) {
  failIf("notesFails");
  return notePage(query.state);
}

export const notesService: NotesService = {
  getNote: (workspaceId, noteId) =>
    read(
      workspaceId,
      () => {
        failIf("noteFails");
        return versioned(current(noteId));
      },
      { empty: versioned(notesFixtures.noneNotEnoughData) },
    ),
  updateNote: (workspaceId, noteId, change, { ifMatch, idempotencyKey }) =>
    read(workspaceId, () =>
      updates.run(idempotencyKey, { noteId, change, ifMatch }, () =>
        update(noteId, change, ifMatch),
      ),
    ),
  listNotes: (workspaceId, query) =>
    read(workspaceId, () => notes(query), { empty: notesFixtures.waitingNone }),
  decide: (workspaceId, approvalId, decision, { idempotencyKey }) =>
    read(workspaceId, () =>
      decisions.run(idempotencyKey, { approvalId, decision }, () =>
        decide(approvalId, decision),
      ),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock notes service: If-Match and content_hash checked; an edit raises approval.requested, a decision approval.decided.
