import type { ComplaintDraft } from "../schemas/complaint-schema";
import type { Segment, TextBlock } from "../schemas/reply-schema";

export const FIGURE_FACT = "count.Hbr2Cells";
export const CARE_DESK = {
  name: "Care desk",
  address: "care.desk@example.com",
};

const t = (text: string): Segment => ({ text });
const paragraph = (...segments: Segment[]): TextBlock => ({
  kind: "paragraph",
  segments,
});

function bodyOf(count: string, held: boolean): TextBlock[] {
  const figure: Segment = {
    figure: {
      text: count,
      fact_id: FIGURE_FACT,
      check: held ? "held" : "match",
    },
  };
  return [
    paragraph(t("Hello,")),
    paragraph(
      t(
        "We checked the network serving Harbour Road, Old Town for 15 to 17 Nov. Of the ",
      ),
      figure,
      t(
        " cells serving the area, NR_0412_2 has been working below its normal level since Sunday, which can make mobile data slow. It is on today's report for our engineers.",
      ),
    ),
    paragraph(
      t(
        "We can't confirm the evening pattern yet, because we only have daily figures for these cells.",
      ),
    ),
    paragraph(t("Kind regards, North region network operations")),
  ];
}

export function harbourDraft(held = false): ComplaintDraft {
  const check = held
    ? { matched: 0, total: 1, mismatches: [{ figure: "3", source_value: "2" }] }
    : { matched: 1, total: 1, mismatches: [] };
  return {
    subject: "Re: Fwd: Complaint, slow mobile data",
    attachments: [],
    body: bodyOf(held ? "3" : "2", held),
    written_by: { kind: "model", name: "CellScribe", user_id: null },
    written_at: "2026-11-18T05:05:00Z",
    number_check: check,
    fallback: null,
    reply_id: "019a8d29-0d1e-7f2a-9b3c-4d5e6f7a8b01",
    version: 1,
    to_label: CARE_DESK.name,
    content_hash:
      "sha256:1b34d5bff5b863962dca217fc9107f9d7877c65c353b88445fdd7a5a5d6fc73e",
  };
}
// Mock only: Harbour Road's draft as the model wrote it, with one figure the facts hold, or the same one written as 3 and held back.
