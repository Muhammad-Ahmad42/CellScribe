import { now } from "@/lib/clock";
import { mockContentHash } from "@/lib/mock";
import { approvalReasonsFixtures } from "@/lib/approvals/mocks/approval-reasons.fixtures";

import type {
  Approval,
  ApprovalDecision,
  Note,
  NoteApproval,
  NoteUpdate,
} from "../lib/worklist-types";
import { checkedText } from "./mock-number-check";
import { ME } from "./notes.fixtures";

const NOTE_REASONS =
  approvalReasonsFixtures.v1.data.find((entry) => entry.subject_type === "note")
    ?.reasons ?? [];

function written(note: Note, text: string): Note {
  return {
    ...checkedText(note, text),
    fallback: null,
    written_by: { kind: "person", name: ME.name, user_id: ME.id },
    written_at: new Date(now()).toISOString(),
  };
}

function ticked(note: Note, ids: readonly string[]): Note {
  const actions = note.actions.map((item) => ({
    ...item,
    selected: ids.includes(item.id),
  }));
  return { ...note, actions };
}

export function edited(note: Note, update: NoteUpdate): Note {
  const version = note.version + 1;
  const ids = update.action_ids;
  const marked = ids ? ticked(note, ids) : note;
  const next =
    update.text === undefined ? marked : written(marked, update.text);
  const content_hash = mockContentHash(`${note.id}-v${version}`);
  return {
    ...next,
    version,
    approval: next.approval && { ...next.approval, content_hash },
  };
}

const ELSEWHERE =
  "PSCell change success on NR_0412_2 fell to 51.5% on 17 Nov. The transport team is checking the ring.";

export function editedElsewhere(note: Note): Note {
  const next = edited(note, { text: ELSEWHERE });
  const written_by = {
    kind: "person" as const,
    name: "Layla Haddad",
    user_id: null,
  };
  return { ...next, written_by };
}

export function decided(note: Note, decision: ApprovalDecision): Note {
  const approval = note.approval as NoteApproval;
  const rejected = decision.decision === "rejected";
  const reason = rejected
    ? (NOTE_REASONS.find((item) => item.code === decision.reason_code)?.short ??
      null)
    : null;
  return {
    ...note,
    version: note.version + 1,
    state: rejected ? "rejected" : "approved",
    allowed_actions: [],
    withheld_actions: [],
    approval: {
      ...approval,
      status: "decided",
      waiting_for_you: false,
      decision: decision.decision,
      decided_by: ME,
      decided_at: new Date(now()).toISOString(),
      reason_label: reason,
    },
  };
}

export function approvalOf(note: Note): Approval {
  const approval = note.approval as NoteApproval;
  return {
    id: approval.id,
    subject_type: "note",
    title: "Note on NR_0412_2",
    label: "NR_0412_2",
    severity: "critical",
    number_check: {
      matched: note.number_check.matched,
      total: note.number_check.total,
      held_back: note.number_check.mismatches.length,
    },
    detail: null,
    built_at: null,
    requested_at: approval.requested_at,
    why: "Notes on critical issues need a reviewer",
    approver_label: approval.approver_name,
    allowed_actions: [],
    withheld_actions: [],
    target: { nav_id: "worklist.issue", params: { issueId: note.issue_id } },
    content_hash: approval.content_hash,
    status: approval.status,
    decision: approval.decision,
    decided_by: approval.decided_by,
    decided_at: approval.decided_at,
    reason_label: approval.reason_label,
    sent_at: null,
  };
}
// Mock only: what an edit, a tick and a decision do to the in-memory note, and the decided approval the API answers.
