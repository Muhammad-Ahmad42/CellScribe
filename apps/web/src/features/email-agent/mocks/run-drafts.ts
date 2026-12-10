import type { AgentRunDraft } from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { Segment, TextBlock } from "../schemas/reply-schema";

const t = (text: string): Segment => ({ text });
const f = (text: string, fact_id: string): Segment => ({
  figure: { text, fact_id, check: "match" },
});
const paragraph = (...segments: Segment[]): TextBlock => ({
  kind: "paragraph",
  segments,
});

const DAILY_BODY: TextBlock[] = [
  paragraph(t("Hello Optimisation team,")),
  paragraph(
    t("The 17 Nov report for the North region covers "),
    f("956", "count.Day17Cells"),
    t(" cells in "),
    f("4", "count.Day17Files"),
    t(" files. Data health is "),
    f("92", "health.Day17Score"),
    t(" of 100."),
  ),
  {
    kind: "list",
    items: [
      [
        f("31", "count.Day17Issues"),
        t(" issues: "),
        f("4", "count.Day17Critical"),
        t(" critical, "),
        f("11", "count.Day17Major"),
        t(" major and "),
        f("16", "count.Day17Minor"),
        t(" minor."),
      ],
      [
        t("NR_0412_2: PSCell change success "),
        f("51.5%", "baseline.Lm3Rt8Wq"),
        t(" against a normal of "),
        f("74.5%", "aggregate.Wk46Av99"),
        t("; the likely cause is transport."),
      ],
    ],
  },
];

type Extras = Pick<
  AgentRunDraft,
  "data_used" | "not_checked" | "not_enough_data"
>;

const DAILY_EXTRAS: Extras = {
  data_used: "Daily KPI files, 17 Nov · each cell's normal",
  not_checked: ["Busy hour: no hourly data in these files"],
  not_enough_data: [],
};

const NONE: Extras = { data_used: null, not_checked: [], not_enough_data: [] };

export function draftOf(
  item: EmailListItem,
  at: string,
  replyId: string,
): AgentRunDraft {
  const daily = item.email_type === "kpi_report";
  const subject = daily
    ? "Re: Daily KPI report, North region | 4 critical cells, 2 network-wide episodes"
    : `Re: ${item.subject}`;
  return {
    subject,
    attachments: [],
    body: daily
      ? DAILY_BODY
      : [
          paragraph(t(`Hello ${item.sender.name ?? "there"},`)),
          paragraph(t("Here is what CellScribe found in the latest files.")),
        ],
    written_by: { kind: "model", name: "CellScribe", user_id: null },
    written_at: at,
    number_check: daily
      ? { matched: 18, total: 18, mismatches: [] }
      : { matched: 0, total: 0, mismatches: [] },
    fallback: null,
    reply_id: replyId,
    kind: "reply",
    ...(daily ? DAILY_EXTRAS : NONE),
  };
}

export const notEnough = (draft: AgentRunDraft): AgentRunDraft => ({
  ...draft,
  not_enough_data: [
    "Evening pattern: only daily data in these files, so the reply says it can't be confirmed yet.",
  ],
});
// Mock only: the daily report's draft with its figures, a plain draft for the other types, and the claim a variant adds.
