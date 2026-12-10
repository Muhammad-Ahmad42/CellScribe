"use client";

import type { AnswerCitation, IssueCitation } from "../schemas/question";
import type { QuestionEntry } from "../store/ask-store";

const isIssue = (citation: AnswerCitation): citation is IssueCitation =>
  citation.kind === "issue";

export function useCurrentAnswer(entry: QuestionEntry | null) {
  const answer = entry?.answer ?? null;
  const citations = answer?.citations ?? [];
  const notes = citations.filter(isIssue).filter((issue) => issue.note);
  const editable = notes.filter((issue) =>
    issue.note?.allowed_actions.includes("edit"),
  );
  const withheld = notes
    .flatMap((issue) => issue.note?.withheld_actions ?? [])
    .find((action) => action.action === "edit");
  return {
    answer,
    facts: answer?.facts ?? [],
    running: Boolean(entry?.sending || answer?.status === "running"),
    checked:
      answer?.status === "answered" || answer?.status === "not_enough_data",
    notes,
    editable,
    withheldReason: withheld?.reason ?? null,
  };
}

export type CurrentAnswer = ReturnType<typeof useCurrentAnswer>;
// The answer shown (D11 §4, §7): its facts, whether it still runs or was checked, and the cited notes "Add to note" may target.
