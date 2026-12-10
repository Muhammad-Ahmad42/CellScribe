import { problemFixtures, runMock } from "@/lib/mock";

import { askProblems } from "../mocks/ask-problems";
import { ASK_SOURCE, askVariant, failAsk } from "../mocks/ask-source";
import type { NotesService } from "./notes-service";

export const notesService: NotesService = {
  addAnswer: (_workspaceId, noteId, _questionId, options) =>
    runMock(ASK_SOURCE, () => {
      const chosen = askVariant();
      if (chosen === "noteAddConflict") failAsk(askProblems.noteChanged);
      if (chosen === "noteAddFails") failAsk(problemFixtures.unavailable);
      return { id: noteId, version: options.version + 1 };
    }),
};
// The mock notes service of D11: the note's next version, or 412 (noteAddConflict) or 503 (noteAddFails) as the variant asks.
