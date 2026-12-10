import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import type { Approval, Note, NotePage } from "../lib/worklist-types";
import { approvalAnswerSchema } from "../schemas/approval-answer-schema";
import { notePageSchema, noteSchema } from "../schemas/note-schema";
import { parsed, queryOf, workspacePath } from "./http-parse";
import type { NotesService } from "./notes-service";

const notePath = (workspaceId: string, noteId: string) =>
  workspacePath(workspaceId, `/notes/${pathSegment(noteId)}`);

export const notesService: NotesService = {
  async getNote(workspaceId, noteId) {
    const response = await http.get<unknown>(notePath(workspaceId, noteId));
    const data = parsed<Note>(noteSchema, response.data, "note");
    return { data, version: versionOf(response) ?? `"${data.version}"` };
  },
  async updateNote(workspaceId, noteId, update, options) {
    const response = await http.patch<unknown>(
      notePath(workspaceId, noteId),
      update,
      {
        headers: options.ifMatch ? { "If-Match": options.ifMatch } : {},
      },
    );
    const data = parsed<Note>(noteSchema, response.data, "note");
    return { data, version: versionOf(response) ?? `"${data.version}"` };
  },
  async listNotes(workspaceId, query) {
    const params = queryOf({
      run_id: query.runId,
      state: query.state,
      limit: query.limit,
    });
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/notes"),
      { params },
    );
    return parsed<NotePage>(notePageSchema, response.data, "notes");
  },
  async decide(workspaceId, approvalId, decision, options) {
    const path = workspacePath(
      workspaceId,
      `/approvals/${pathSegment(approvalId)}/decision`,
    );
    const response = await http.post<unknown>(path, decision, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed<Approval>(approvalAnswerSchema, response.data, "decision");
  },
};
// The live notes service: GET and PATCH /notes/{id} with its ETag, GET /notes, and POST /approvals/{id}/decision, parsed with Zod.
