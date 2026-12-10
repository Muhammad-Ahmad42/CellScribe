import {
  complaintCellResultValues,
  complaintPlaceMethodValues,
  complaintStateValues,
  complaintStepValues,
  complaintVerdictValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { type ReplyWords, replyWords } from "./reply-words";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), text);

const plural = group(["one", "other"]);

const viewSchema = z.object({
  ...group(["meta", "review", "viewOnlyLead", "viewOnly"]).shape,
  banner: group([
    "nothingSent",
    "returnedLead",
    "returned",
    "failedLead",
    "failed",
    "sentLead",
  ]),
  message: z.object({
    ...group(["masked", "allowlisted", "authenticated", "none"]).shape,
    attachments: plural,
  }),
  findings: z.object({
    ...group(["title", "checked", "none", "notMatched", "notEnough"]).shape,
    cells: plural,
  }),
  partial: group(["lead", "line"]),
  stale: group(["lead", "body"]),
  time: group(["range", "window", "windowPart"]),
  draft: z.object({
    ...group([
      "title",
      "writtenBy",
      "editedBy",
      "you",
      "heldLead",
      "heldRest",
      "subject",
      "to",
      "send",
      "saveFirst",
      "hint",
      "empty",
    ]).shape,
    match: plural,
    held: plural,
  }),
  place: group(["title", "place", "matched", "when", "checked"]),
  cells: group(["title", "figure", "against", "outages"]),
  checking: group(["title"]),
  release: group([
    "title",
    "drafted",
    "checked",
    "waiting",
    "approved",
    "approvedBy",
    "rejected",
    "sent",
    "edited",
    "editedYou",
  ]),
  toasts: group(["sent", "alreadySent", "sendFailed", "forbidden"]),
  announce: z.object({
    ...group(["ready", "failed", "sent"]).shape,
    steps: names(complaintStepValues),
  }),
});

const complaintsSchema = z.object({
  ...group([
    "title",
    "heading",
    "hint",
    "error",
    "errorOne",
    "cellsError",
    "loading",
    "loadingOne",
    "dash",
    "more",
    "moreFailed",
  ]).shape,
  line: group(["assigned", "all"]),
  card: group([
    "label",
    "received",
    "receivedOn",
    "from",
    "you",
    "assigned",
    "unassigned",
    "verdict",
    "open",
    "openName",
  ]),
  states: names(complaintStateValues),
  steps: names(complaintStepValues),
  verdicts: names(complaintVerdictValues),
  results: names(complaintCellResultValues),
  methods: names(complaintPlaceMethodValues),
  side: group([
    "title",
    "line",
    "customer",
    "customerValue",
    "place",
    "placeValue",
    "checks",
    "checksValue",
    "replies",
    "approves",
    "note",
  ]),
  empty: group(["assignedTitle", "assignedLine", "allTitle", "allLine"]),
  view: viewSchema,
});

const messagesSchema = z.object({
  "email-agent": z.object({ complaints: complaintsSchema }),
});

export type ComplaintWords = z.infer<typeof complaintsSchema> & {
  reply: ReplyWords;
};

export function complaintWords(
  messages: unknown,
  crumbs: ReplyWords["crumbs"],
): ComplaintWords {
  const parsed = messagesSchema.parse(messages);
  const { complaints } = parsed["email-agent"];
  return { ...complaints, reply: replyWords(messages, crumbs) };
}
// F8's words (F8 §8): the email-agent namespace's complaints group checked by Zod on the server, with F5's words for the shared editor.
