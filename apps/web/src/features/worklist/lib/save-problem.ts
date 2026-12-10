import type { AppError } from "@/lib/errors";

import { failureLine } from "./failure-line";
import type { IssueWords } from "./issue-words";

export type SaveProblem =
  | { kind: "changed" }
  | { kind: "failed"; line: string }
  | { kind: "invalid"; message: string };

export function saveProblem(error: AppError, words: IssueWords): SaveProblem {
  if (error.kind === "conflict") return { kind: "changed" };
  if (error.kind === "validation") {
    const message = error.fields.text?.[0] ?? words.own.textMissing;
    return { kind: "invalid", message };
  }
  const line = failureLine(words.own.saveFailed, error, words.states);
  return { kind: "failed", line };
}
// What a refused save shows in the editor (D4 §7): the note changed, the text refused, or the failure with its cause line.
