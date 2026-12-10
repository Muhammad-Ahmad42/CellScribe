import type { WriteOptions } from "@/lib/store";

import type {
  Approval,
  ApprovalDecision,
  Note,
  NotePage,
  NoteUpdate,
} from "../lib/worklist-types";

export type Versioned<T> = { data: T; version: string | null };

export type NotesQuery = {
  runId: string;
  state?: Note["state"];
  limit: number;
};

export interface NotesService {
  getNote(workspaceId: string, noteId: string): Promise<Versioned<Note>>;
  updateNote(
    workspaceId: string,
    noteId: string,
    update: NoteUpdate,
    options: WriteOptions,
  ): Promise<Versioned<Note>>;
  listNotes(workspaceId: string, query: NotesQuery): Promise<NotePage>;
  decide(
    workspaceId: string,
    approvalId: string,
    decision: ApprovalDecision,
    options: WriteOptions,
  ): Promise<Approval>;
  subscribe?(listener: () => void): () => void;
}
// The notes service (D4, E6): one note with its version, its edits and ticks, a run's notes, and the decision on its approval.
