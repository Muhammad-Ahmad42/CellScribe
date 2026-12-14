import type { Reply, Segment } from "../schemas/reply-schema";

export const NORTH_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const REGULATOR_REPLY_ID = "019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04";
export const REGULATOR_APPROVAL_ID = "019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5";

const t = (text: string): Segment => ({ text });
const f = (text: string, fact_id: string): Segment => ({
  figure: { text, fact_id, check: "match" },
});

const source = (fact_id: string, label: string) => ({ fact_id, label });
const WEEKLY = "kpi_weekly_wk46.csv · 956 rows";

export const regulatorDesk: Reply = {
  id: REGULATOR_REPLY_ID,
  kind: "external_reply",
  version: 1,
  title: "Reply to the regulator desk",
  thread_label: "Regulator desk",
  email_type: "management_request",
  type_confidence_pct: 96,
  email_id: "019a8d10-2c3d-7e4f-8a5b-6c7d8e9f0a12",
  care_agent: null,
  message: {
    sender_name: "Service Quality Desk",
    sender_address: "quality.desk@regulator.example",
    received_at: "2026-11-18T04:05:00Z",
    subject: "North region: service availability for week 46",
    body: {
      format: "text",
      content:
        "Please send the weekly service availability and dropped-call rate for the North region for week 46. List any cell below the 99.0% availability target and the reason for it.",
    },
    gate_checks: [
      {
        label: "Sender on the allowlist",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
      {
        label: "Sender authenticated",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
      {
        label: "No attachments",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
    ],
  },
  draft: {
    subject: "Re: North region: service availability for week 46",
    attachments: [{ name: "North_week46_availability.xlsx" }],
    body: [
      { kind: "paragraph", segments: [t("Dear Service Quality Desk,")] },
      {
        kind: "paragraph",
        segments: [
          t(
            "For week 46 (9 to 15 Nov), service availability in the North region was ",
          ),
          f("99.31%", "aggregate.Wk46Av99"),
          t(", above the 99.0% target. The dropped-call rate was "),
          f("0.62%", "aggregate.Wk46Dc62"),
          t("."),
        ],
      },
      {
        kind: "paragraph",
        segments: [
          f("3", "count.Wk46Bt03"),
          t(" cells were below the availability target during the week:"),
        ],
      },
      {
        kind: "list",
        items: [
          [
            t("NR_0174_1 at "),
            f("97.8%", "aggregate.C174Wk46"),
            t(": a power outage on 12 Nov, restored the same day"),
          ],
          [
            t("NR_0233_2 at "),
            f("98.4%", "aggregate.C233Wk46"),
            t(": planned maintenance on 13 Nov"),
          ],
          [
            t("NR_0390_3 at "),
            f("98.9%", "aggregate.C390Wk46"),
            t(": the cause is still being investigated"),
          ],
        ],
      },
      {
        kind: "paragraph",
        segments: [t("The cell-by-cell table is attached.")],
      },
      {
        kind: "paragraph",
        segments: [t("Kind regards,\nNorth region network operations")],
      },
    ],
    written_by: { kind: "model", name: "CellScribe", user_id: null },
    written_at: "2026-11-18T04:22:00Z",
    number_check: { matched: 6, total: 6, mismatches: [] },
    fallback: null,
  },
  recipients: {
    from_label: "North operations mailbox",
    to: [{ label: "quality.desk@regulator.example", external: true }],
    cc: [{ label: "North region operations team", external: false }],
  },
  approval: {
    id: REGULATOR_APPROVAL_ID,
    status: "pending",
    decision: null,
    requested_at: "2026-11-18T05:00:00Z",
    decided_by: null,
    decided_at: null,
    reason_label: null,
    content_hash:
      "sha256:b04f77f605ec755626a28950534d2454de23e2e559468ae5017c03df5ed67385",
    rule_label: "External reply: a manager approves",
    approver_label: "A manager",
    waiting_for_you: true,
  },
  delivery: { status: "not_sent", sent_at: null, attempts: 0 },
  steps: [
    {
      kind: "drafted",
      state: "done",
      at: "2026-11-18T04:22:00Z",
      by_name: null,
      by_you: false,
      line: "Read-only queries on week 46 files",
    },
    {
      kind: "checked",
      state: "done",
      at: "2026-11-18T04:22:00Z",
      by_name: null,
      by_you: false,
      line: "6 of 6 figures match the source rows",
    },
    {
      kind: "waiting",
      state: "current",
      at: "2026-11-18T05:00:00Z",
      by_name: null,
      by_you: false,
      line: "External reply: a manager approves",
    },
    {
      kind: "sending",
      state: "to_do",
      at: null,
      by_name: null,
      by_you: false,
      line: null,
    },
  ],
  figures: [
    {
      fact_id: "aggregate.Wk46Av99",
      label: "Availability, North",
      value: 99.31,
      unit: "%",
      no_cause: false,
      sources: [source("aggregate.Wk46Av99", WEEKLY)],
    },
    {
      fact_id: "aggregate.Wk46Dc62",
      label: "Dropped-call rate",
      value: 0.62,
      unit: "%",
      no_cause: false,
      sources: [source("aggregate.Wk46Dc62", WEEKLY)],
    },
    {
      fact_id: "count.Wk46Bt03",
      label: "Cells below target",
      value: 3,
      unit: "cells",
      no_cause: false,
      sources: [source("count.Wk46Bt03", "kpi_weekly_wk46.csv · 3 rows")],
    },
    {
      fact_id: "aggregate.C174Wk46",
      label: "NR_0174_1",
      value: 97.8,
      unit: "%",
      no_cause: false,
      sources: [
        source("aggregate.C174Wk46", "kpi row 174"),
        source("alarm.A1028Wk46", "alarms_wk46.csv · row 1,028"),
      ],
    },
    {
      fact_id: "aggregate.C233Wk46",
      label: "NR_0233_2",
      value: 98.4,
      unit: "%",
      no_cause: false,
      sources: [
        source("aggregate.C233Wk46", "kpi row 233"),
        source("change.Chg2291", "change CHG-2291"),
      ],
    },
    {
      fact_id: "aggregate.C390Wk46",
      label: "NR_0390_3",
      value: 98.9,
      unit: "%",
      no_cause: true,
      sources: [source("aggregate.C390Wk46", "kpi row 390")],
    },
  ],
  partial: null,
  allowed_actions: ["approve", "reject", "edit"],
  withheld_actions: [],
};
// Mock only: the regulator desk's external reply waiting for the Manager, as the F5 board draws it, with the contract example's IDs.
