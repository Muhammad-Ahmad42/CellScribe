import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { ReplyWords } from "./reply-words";

export type SaveProblem =
  | { kind: "failed" | "changed"; cause: string }
  | { kind: "invalid"; message: string }
  | null;

export function saveProblem(error: AppError, words: ReplyWords): SaveProblem {
  const { editor, shared } = words;
  if (error.kind === "validation") {
    const message = error.fields.body?.[0] ?? editor.missing;
    return { kind: "invalid", message };
  }
  if (error.status === 412) {
    return { kind: "changed", cause: editor.changedSave };
  }
  if (error.kind === "permission") {
    return { kind: "failed", cause: editor.saveForbidden };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const cause = fillTemplate(shared.cause.rateLimited, { seconds });
    return { kind: "failed", cause };
  }
  return { kind: "failed", cause: shared.cause[error.cause ?? "server"] };
}
// What a failed save shows in F5's editor (F5 §8): the field's message on 422, the changed banner on 412, else why it could not save.
