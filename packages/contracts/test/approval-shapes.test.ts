import { describe, expect, it } from "vitest";

import {
  approvalReasonCodeValues,
  type components,
  type operations,
} from "../generated/schema.ts";

type Schemas = components["schemas"];
type Decision = Schemas["ApprovalDecision"];

const approve = {
  decision: "approved",
  content_hash: "sha256:4914e23374bb211e3dca0df7636fefffc7fedd94f1340ae81c7d6c07b7113e9b",
} satisfies Decision;

const reject = {
  decision: "rejected",
  content_hash: "sha256:b04f77f605ec755626a28950534d2454de23e2e559468ae5017c03df5ed67385",
  reason_code: "needs_person",
  note: "The regulator desk wants the operations lead to answer.",
} satisfies Decision;

function reasonOf(decision: Decision): string | null {
  return decision.decision === "rejected" ? decision.reason_code : null;
}

const summary = {
  waiting_for_you: 3,
  waiting_for_others: 5,
  decided_today: 4,
  by_type: [
    { subject_type: "note", count: 1 },
    { subject_type: "reply", count: 0 },
  ],
  checked_at: "2026-11-18T05:40:00Z",
} satisfies Schemas["ApprovalsSummary"];

const rules = {
  autonomy: "advise",
  rules: [
    { subject_type: "reply", label: "Routine internal replies", approver_label: null },
    { subject_type: "note", label: "Notes on critical and major issues", approver_label: "Assigned reviewer" },
  ],
} satisfies Schemas["ApprovalRules"];

const waitingStep = {
  kind: "waiting",
  state: "current",
  at: "2026-11-18T05:00:00Z",
  by_name: null,
  by_you: false,
  line: "External reply: a manager approves",
} satisfies Schemas["ReplyStep"];

const cellList = {
  kind: "list",
  items: [
    [
      { text: "NR_0174_1 at " },
      { figure: { text: "97.8%", fact_id: "aggregate.C174Wk46", check: "match" } },
    ],
  ],
} satisfies Schemas["TextBlock"];

const O7_REASON_LISTS = {
  note: ["figure_wrong", "cause_wrong", "not_enough_evidence", "not_a_real_issue", "other"],
  reply: ["figure_wrong", "needs_person", "wrong_recipients", "other"],
  complaint_reply: ["figure_wrong", "verdict_wrong", "needs_rewording", "other"],
  report: ["figure_wrong", "files_missing", "wrong_recipients", "other"],
  recipient_list_change: ["address_wrong", "should_not_get_it", "someone_missing", "other"],
} satisfies Partial<Record<Schemas["ApprovalSubjectType"], Schemas["ApprovalReasonCode"][]>>;

type DecideHeaders = operations["decideApproval"]["parameters"]["header"];
type ReplyHeaders = operations["updateReply"]["parameters"]["header"];
type ApprovalsQuery = NonNullable<operations["listApprovals"]["parameters"]["query"]>;

const decideHeaders: DecideHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b" };
const replyHeaders: ReplyHeaders = { "If-Match": '"1"' };
const decidedToday: ApprovalsQuery = { view: "decided_today", limit: 50 };

describe("the generated shapes of E7, F5 and O7", () => {
  it("narrow a decision by its kind, a reason only on rejection", () => {
    expect([approve, reject].map(reasonOf)).toEqual([null, "needs_person"]);
  });

  it("send the content hash the person saw with every decision (0010 · E7-Q5)", () => {
    expect(approve.content_hash).toMatch(/^sha256:/);
    expect(decideHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("type E7's counts and its side card, a rule with nobody named", () => {
    expect(summary.by_type.map((entry) => entry.count)).toEqual([1, 0]);
    expect(rules.rules[0]?.approver_label).toBeNull();
  });

  it("type F5's timeline step and a list of checked segments", () => {
    expect(waitingStep.state).toBe("current");
    expect(cellList.items[0]).toHaveLength(2);
    expect(replyHeaders["If-Match"]).toBe('"1"');
  });

  it("hold exactly the reason codes of O7 §6.2's lists (P100)", () => {
    const listed = new Set(Object.values(O7_REASON_LISTS).flat());
    expect(listed).toEqual(new Set(approvalReasonCodeValues));
  });

  it("type O7's reason catalogue, one entry per subject type", () => {
    const catalogue: Schemas["ApprovalReasons"] = {
      data: [
        {
          subject_type: "note",
          reasons: O7_REASON_LISTS.note.map((code) => ({ code, chip: code, short: code })),
        },
      ],
    };
    expect(catalogue.data[0]?.reasons).toHaveLength(5);
  });

  it("type E7's tab query", () => {
    expect(decidedToday.view).toBe("decided_today");
  });
});
// Tests that the generated E7, F5 and O7 types accept the specs' fixture shapes and narrow a decision by kind.
