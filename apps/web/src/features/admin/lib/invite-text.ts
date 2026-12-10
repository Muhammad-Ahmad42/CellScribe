import { type AppError, errorCause } from "@/lib/errors";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { InviteWords } from "./invite-words";
import { splitProblem } from "./invite-checks";

export function problemText(words: InviteWords, message: string): string {
  const [name, workspace = "", role = ""] = splitProblem(message);
  const template = words.problems[name as keyof InviteWords["problems"]];
  return template ? fillTemplate(template, { workspace, role }) : message;
}

export function summaryText(
  words: InviteWords,
  people: number,
  invitations: number,
): string {
  const who = pluralTemplate(words.people, people);
  const what = pluralTemplate(words.invitations, invitations);
  return `${who} · ${what}`;
}

export function sendText(words: InviteWords, count: number): string {
  if (count === 0) return words.send;
  return fillTemplate(count === 1 ? words.sendOne : words.sendMany, { count });
}

export function causeText(words: InviteWords, error: AppError): string {
  if (error.kind === "rate_limited") {
    return fillTemplate(words.cause.rateLimited, {
      seconds: String(error.retryAfter ?? 0),
    });
  }
  return words.cause[errorCause(error) ?? "server"];
}
// O12's sentences from its words: a check's message, the count line, the primary's label, and the shared cause line of a failure.
