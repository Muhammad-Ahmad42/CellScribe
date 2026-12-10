import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { approvalReasonsFixtures } from "./mocks/approval-reasons.fixtures";
import { reasonsFor, type RejectSubjectType } from "./reject-reasons";
import {
  type RejectSubject,
  rejectText,
  rejectWordsSchema,
} from "./reject-words";

const words = rejectWordsSchema.parse(
  JSON.parse(
    readFileSync(join(process.cwd(), "messages/en/reject.json"), "utf8"),
  ),
);

type Expected = {
  subject: Omit<RejectSubject, "type" | "context">;
  title: string;
  queueTitle: string;
  line: string;
  field?: string;
  submit: string;
  chips: string[];
};

const REPLY_CHIPS = [
  "A figure is wrong",
  "Needs a person to answer",
  "Wrong recipients",
  "Other",
];
const REPLY_LINE =
  "Nothing is sent. The regulator desk email goes back to the queue with your reason.";

const EXPECTED: Record<RejectSubjectType, Expected> = {
  note: {
    subject: { label: "NR_0412_2" },
    title: "Reject the note",
    queueTitle: "Reject the note on NR_0412_2",
    line: "The reason goes to the cell's history and helps CellScribe learn.",
    field: "What should it say instead?",
    submit: "Reject note",
    chips: [
      "A figure is wrong",
      "The cause is wrong",
      "Not enough evidence",
      "Not a real issue",
      "Other",
    ],
  },
  reply: {
    subject: { label: "the regulator desk" },
    title: "Reject the reply",
    queueTitle: "Reject the reply to the regulator desk",
    line: REPLY_LINE,
    submit: "Reject reply",
    chips: REPLY_CHIPS,
  },
  external_reply: {
    subject: { label: "the regulator desk" },
    title: "Reject the reply",
    queueTitle: "Reject the external reply to the regulator desk",
    line: REPLY_LINE,
    submit: "Reject reply",
    chips: REPLY_CHIPS,
  },
  complaint_reply: {
    subject: { label: "Riverside", careAgent: "Sam Example" },
    title: "Reject the complaint reply",
    queueTitle: "Reject the complaint reply for Riverside",
    line: "Nothing is sent. The reply goes back to Sam Example with your reason, to edit and send again.",
    submit: "Reject reply",
    chips: [
      "A figure is wrong",
      "The verdict is wrong",
      "Needs rewording",
      "Other",
    ],
  },
  report: {
    subject: { label: "North region", recipients: "North region" },
    title: "Reject the report",
    queueTitle: "Reject the report for North region",
    line: "Nothing is sent to North region. CellScribe keeps the reason with the report.",
    submit: "Reject report",
    chips: [
      "A figure is wrong",
      "Files are missing",
      "Wrong recipients",
      "Other",
    ],
  },
  change_draft: {
    subject: { label: "NR_0291_3" },
    title: "Reject the change draft",
    queueTitle: "Reject the change draft for NR_0291_3",
    line: "Nothing is changed on the network. CellScribe keeps the reason with the draft.",
    submit: "Reject draft",
    chips: ["A figure is wrong", "Not enough evidence", "Other"],
  },
  recipient_list_change: {
    subject: { label: "RAN optimisation" },
    title: "Reject the change to RAN optimisation",
    queueTitle: "Reject the change to RAN optimisation",
    line: "The list stays as it is. CellScribe keeps the reason with the change.",
    submit: "Reject change",
    chips: [
      "An address is wrong",
      "Someone shouldn't get it",
      "Someone is missing",
      "Other",
    ],
  },
};

const TYPES = Object.keys(EXPECTED) as RejectSubjectType[];

describe("O7 words itself for each subject type", () => {
  it.each(TYPES)("%s: its title, line, field, chips and button", (type) => {
    const { subject, chips, queueTitle, ...page } = EXPECTED[type];
    const onPage = rejectText(words, { type, context: "page", ...subject });
    expect(onPage).toMatchObject({ field: "Anything to add?", ...page });
    const queue = rejectText(words, { type, context: "queue", ...subject });
    expect(queue).toMatchObject({
      title: queueTitle,
      field: "Anything to add?",
      placeholder: "Say what should change",
      submit: "Reject",
      submitName: queueTitle,
    });
    const reasons = reasonsFor(approvalReasonsFixtures.v2, type);
    expect(reasons?.map((reason) => reason.chip)).toEqual(chips);
  });
});
// Unit tests of O7 §6.1 and §6.2: the seven subject types' titles, lines, fields, buttons and chips, on their page and in E7's queue.
