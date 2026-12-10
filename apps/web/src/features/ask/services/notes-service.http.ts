import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { addedToNoteSchema, type AddedToNote } from "../schemas/question";
import type { NotesService } from "./notes-service";

export const notesService: NotesService = {
  async addAnswer(workspaceId, noteId, questionId, options) {
    const path = `/v1/workspaces/${pathSegment(workspaceId)}/notes/${pathSegment(noteId)}`;
    const headers = writeHeaders({
      idempotencyKey: options.idempotencyKey,
      ifMatch: `"${options.version}"`,
    });
    const response = await http.patch<unknown>(
      path,
      { add_answer: questionId },
      { headers },
    );
    const parsed = addedToNoteSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The note answer broke the contract.",
      });
    }
    return parsed.data satisfies AddedToNote;
  },
};
// The live notes service of D11: PATCH …/notes/{id} with { add_answer }, If-Match and an Idempotency-Key, parsed with Zod.
