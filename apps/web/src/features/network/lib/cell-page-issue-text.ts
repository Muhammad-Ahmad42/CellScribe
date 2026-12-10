import { displayName } from "@/lib/format";

import { fill } from "./cell-page-figures";
import type { CellIssue } from "./cell-page-types";
import type { CellPageWords } from "./cell-page-words";

type IssueWords = CellPageWords["issues"];

export function verdictText(issue: CellIssue, words: IssueWords): string {
  const { verdict } = issue;
  if (!verdict) return words.noVerdict;
  const name = displayName(verdict.by.name);
  if (verdict.verdict === "accepted") return fill(words.accepted, { name });
  if (verdict.verdict === "not_sure") return fill(words.notSure, { name });
  if (!verdict.right_cause) return fill(words.rejected, { name });
  const cause = displayName(verdict.right_cause.name);
  return fill(words.changed, { cause, name });
}

export function causeText(issue: CellIssue, words: IssueWords) {
  if (issue.cause) {
    return {
      name: displayName(issue.cause.name),
      confidence: fill(words.confidence, {
        word: issue.cause.confidence_word,
        pct: String(issue.cause.confidence_pct),
      }),
      pct: issue.cause.confidence_pct,
    };
  }
  const none =
    issue.cause_state === "not_enough_data"
      ? words.notEnoughData
      : words.noCause;
  return { name: none, confidence: null, pct: null };
}
// D5's issue history words (D5 §8): the engineers' verdict in words, and the likely cause with its confidence.
