import { fillTemplate } from "@/lib/format";
import * as z from "@/lib/zod";

import type { RejectContext, RejectSubjectType } from "./reject-reasons";
import { sendWordsSchema } from "./send-words";

const word = z.string();

const subjectSchema = z.object({
  noun: word,
  object: word,
  title: word,
  titleQueue: word,
  line: word,
  lineQueue: z.optional(word),
  lineNobody: z.optional(word),
  field: z.optional(word),
  placeholder: z.optional(word),
  help: z.optional(word),
  submit: word,
});

export const rejectWordsSchema = z.object({
  reason: word,
  cancel: word,
  submitQueue: word,
  anythingToAdd: word,
  sayWhatShouldChange: word,
  errors: z.object({ reasonMissing: word, noteMissing: word, noteLong: word }),
  sending: word,
  failed: word,
  kept: word,
  changed: word,
  changedLine: word,
  rateLimited: word,
  loading: word,
  reasonsFailed: word,
  openFailed: word,
  gone: word,
  forbidden: word,
  causes: z.object({ timeout: word, network: word, server: word }),
  send: sendWordsSchema,
  subjects: z.record(
    z.enum([
      "note",
      "reply",
      "external_reply",
      "complaint_reply",
      "report",
      "recipient_list_change",
      "change_draft",
    ]),
    subjectSchema,
  ),
});

export type RejectWords = z.infer<typeof rejectWordsSchema>;

export type RejectSubject = {
  type: RejectSubjectType;
  context: RejectContext;
  label?: string;
  careAgent?: string | null;
  recipients?: string;
};

export type RejectText = Omit<RejectWords, "subjects" | "submitQueue"> & {
  title: string;
  line: string;
  field: string;
  placeholder: string;
  help?: string;
  submit: string;
  submitName?: string;
  noun: string;
  object: string;
};

function lineOf(words: RejectWords, subject: RejectSubject): string {
  const own = words.subjects[subject.type];
  if (subject.type === "complaint_reply" && !subject.careAgent) {
    return own.lineNobody ?? own.line;
  }
  if (subject.context === "queue" && own.lineQueue) return own.lineQueue;
  return own.line;
}

function pageOrQueue(page: string | undefined, queue: string, on: boolean) {
  return on || page === undefined ? queue : page;
}

export function rejectText(
  words: RejectWords,
  subject: RejectSubject,
): RejectText {
  const { subjects, submitQueue, ...shared } = words;
  const own = subjects[subject.type];
  const queue = subject.context === "queue";
  const label = subject.label ?? "";
  const values = {
    label,
    Label: label.charAt(0).toLocaleUpperCase() + label.slice(1),
    careAgent: subject.careAgent ?? "",
    recipients: subject.recipients ?? "",
  };
  const title = fillTemplate(queue ? own.titleQueue : own.title, values);
  return {
    ...shared,
    title,
    line: fillTemplate(lineOf(words, subject), values),
    field: pageOrQueue(own.field, shared.anythingToAdd, queue),
    placeholder: pageOrQueue(
      own.placeholder,
      shared.sayWhatShouldChange,
      queue,
    ),
    help: own.help,
    submit: queue ? submitQueue : own.submit,
    submitName: queue ? title : undefined,
    noun: own.noun,
    object: own.object,
  };
}
// O7's words (O7 §6.1, §8): the reject namespace checked by Zod, and the text one subject shows on its page or in E7's queue.
