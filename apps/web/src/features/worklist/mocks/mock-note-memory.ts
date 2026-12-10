import type { ApprovalReasonCode } from "@/lib/approvals";
import { getMockControls } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";

import type {
  ApprovalDecision,
  CauseLabelRequest,
  Note,
} from "../lib/worklist-types";
import { baseNote } from "./mock-base-note";
import { decided, editedElsewhere } from "./mock-note-writes";
import { variant } from "./mock-reads";

export type GivenLabel = Pick<CauseLabelRequest, "verdict"> & {
  right_cause_code: string | null;
  note: string | null;
};

const DECIDED = "approval.decided";

const memory = {
  key: "",
  seen: 0,
  disturbed: false,
  refused: false,
  notes: new Map<string, Note>(),
  labels: new Map<string, Map<string, GivenLabel>>(),
};

function decisionOf(version: string | null): ApprovalDecision | null {
  const [decision, code] = (version ?? "").split(":");
  if (decision === "approved") return { decision, content_hash: "" };
  if (decision !== "rejected") return null;
  const reason_code = (code ?? "other") as ApprovalReasonCode;
  return { decision, content_hash: "", reason_code };
}

function follow(approvalId: string | null, version: string | null) {
  const decision = decisionOf(version);
  const note = baseNote(null);
  const held = memory.notes.get(note.id) ?? note;
  const waiting = held.approval?.status === "pending";
  if (!decision || !waiting || held.approval?.id !== approvalId) return;
  memory.notes.set(held.id, decided(held, decision));
}

function clear() {
  memory.disturbed = false;
  memory.refused = false;
  memory.notes.clear();
  memory.labels.clear();
}

function sync() {
  const { release, rolePreset } = getMockControls();
  const key = `${variant() ?? ""}|${release}|${rolePreset}`;
  const events = playedMockEvents(DECIDED);
  if (key !== memory.key) {
    if (memory.key) memory.seen = events.length;
    memory.key = key;
    clear();
  }
  for (const event of events.slice(memory.seen)) {
    follow(event.resource_id, event.version);
  }
  memory.seen = events.length;
}

export const noteMemory = {
  read(noteId: string): Note | null {
    sync();
    return memory.notes.get(noteId) ?? baseNote(noteId);
  },
  keep(note: Note): Note {
    memory.notes.set(note.id, note);
    return note;
  },
  refuse() {
    memory.refused = true;
  },
  refused: () => memory.refused,
  byApproval(approvalId: string): Note | null {
    sync();
    const base = baseNote(null);
    const notes = [memory.notes.get(base.id) ?? base];
    return notes.find((note) => note.approval?.id === approvalId) ?? null;
  },
};

export function changeElsewhereOnce(note: Note): Note {
  if (memory.disturbed) return note;
  memory.disturbed = true;
  return noteMemory.keep(editedElsewhere(note));
}

export const labelMemory = {
  read(issueId: string): ReadonlyMap<string, GivenLabel> {
    sync();
    return memory.labels.get(issueId) ?? new Map();
  },
  keep(issueId: string, code: string, given: GivenLabel) {
    sync();
    const held = memory.labels.get(issueId) ?? new Map<string, GivenLabel>();
    held.set(code, given);
    memory.labels.set(issueId, held);
  },
};

export function resetMockWorklist() {
  memory.key = "";
  clear();
  memory.seen = playedMockEvents(DECIDED).length;
}
// Mock only: the notes and labels changed here, and the decisions other mocks raised, until the variant, release or role changes.
