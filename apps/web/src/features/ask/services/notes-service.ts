import type { AddedToNote } from "../schemas/question";

export interface AddAnswerOptions {
  idempotencyKey: string;
  version: number;
}

export interface NotesService {
  addAnswer(
    workspaceId: string,
    noteId: string,
    questionId: string,
    options: AddAnswerOptions,
  ): Promise<AddedToNote>;
}
// D11's own notes service (P39; D11-Q9): PATCH /notes/{id} with { add_answer } and If-Match, the note's new version back.
