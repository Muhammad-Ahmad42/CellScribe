import type { components } from "@cellscribe/contracts";

type ApprovalReasons = components["schemas"]["ApprovalReasons"];
type Entry = ApprovalReasons["data"][number];
type Reason = Entry["reasons"][number];

const figureWrong: Reason = {
  code: "figure_wrong",
  chip: "A figure is wrong",
  short: "a figure is wrong",
};
const wrongRecipients: Reason = {
  code: "wrong_recipients",
  chip: "Wrong recipients",
  short: "wrong recipients",
};
const other: Reason = { code: "other", chip: "Other", short: "other" };

const replyReasons: Reason[] = [
  figureWrong,
  {
    code: "needs_person",
    chip: "Needs a person to answer",
    short: "needs a person to answer",
  },
  wrongRecipients,
  other,
];

const note: Entry = {
  subject_type: "note",
  reasons: [
    figureWrong,
    {
      code: "cause_wrong",
      chip: "The cause is wrong",
      short: "cause is wrong",
    },
    {
      code: "not_enough_evidence",
      chip: "Not enough evidence",
      short: "not enough evidence",
    },
    {
      code: "not_a_real_issue",
      chip: "Not a real issue",
      short: "not a real issue",
    },
    other,
  ],
};

const complaintReply: Entry = {
  subject_type: "complaint_reply",
  reasons: [
    figureWrong,
    {
      code: "verdict_wrong",
      chip: "The verdict is wrong",
      short: "verdict is wrong",
    },
    {
      code: "needs_rewording",
      chip: "Needs rewording",
      short: "needs rewording",
    },
    other,
  ],
};

const report: Entry = {
  subject_type: "report",
  reasons: [
    figureWrong,
    {
      code: "files_missing",
      chip: "Files are missing",
      short: "files are missing",
    },
    wrongRecipients,
    other,
  ],
};

const listChange: Entry = {
  subject_type: "recipient_list_change",
  reasons: [
    {
      code: "address_wrong",
      chip: "An address is wrong",
      short: "an address is wrong",
    },
    {
      code: "should_not_get_it",
      chip: "Someone shouldn't get it",
      short: "someone shouldn't get it",
    },
    {
      code: "someone_missing",
      chip: "Someone is missing",
      short: "someone is missing",
    },
    other,
  ],
};

const mvp: ApprovalReasons = {
  data: [
    note,
    { subject_type: "reply", reasons: replyReasons },
    complaintReply,
    report,
    listChange,
  ],
};

const v1: ApprovalReasons = {
  data: [
    ...mvp.data,
    { subject_type: "external_reply", reasons: replyReasons },
  ],
};

const changeDraft: Entry = {
  subject_type: "change_draft",
  reasons: [
    figureWrong,
    {
      code: "not_enough_evidence",
      chip: "Not enough evidence",
      short: "not enough evidence",
    },
    other,
  ],
};

const v2: ApprovalReasons = { data: [...v1.data, changeDraft] };

export const approvalReasonsFixtures = { mvp, v1, v2 } satisfies Record<
  string,
  ApprovalReasons
>;
// The reason catalogue fixtures (O7 §6.2; P100): the MVP subject types, V1 with the external reply, V2 with the change draft.
