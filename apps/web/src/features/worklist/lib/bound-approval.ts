import type { Note } from "./worklist-types";

export type BoundApproval = { id: string; contentHash: string };

export function bindApproval(note: Note | null): BoundApproval | null {
  const approval = note?.approval;
  return approval
    ? { id: approval.id, contentHash: approval.content_hash }
    : null;
}

export type BindingState = "current" | "changed" | "decided";

export function bindingState(
  note: Note | null,
  bound: BoundApproval,
  action: "approve" | "reject",
): BindingState {
  const approval = note?.approval;
  if (!note || approval?.id !== bound.id) return "changed";
  if (note.state !== "waiting") return "decided";
  if (approval.content_hash !== bound.contentHash) return "changed";
  return note.allowed_actions.includes(action) ? "current" : "changed";
}
// The approval a press is bound to (07 §11): its ID and the hash the person saw, and whether the note is still that one.
