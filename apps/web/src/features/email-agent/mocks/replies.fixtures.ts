import type { Reply } from "../schemas/reply-schema";
import { analysisHeld, southRegion } from "./reply-analysis";
import {
  complaintRiverside,
  complaintRiversideForYou,
  complaintUnassigned,
} from "./reply-others";
import { regulatorDesk } from "./reply-regulator";
import {
  deliveryState,
  expiredAt,
  rejectedAt,
  sentAt,
  step,
  YOU,
} from "./reply-states";
import { unsafeEmail } from "./unsafe-email";

const AT_0814 = "2026-11-18T05:14:00Z";

const figureHeld: Reply = {
  ...regulatorDesk,
  draft: {
    ...regulatorDesk.draft,
    body: regulatorDesk.draft.body.map((block) =>
      block.kind === "paragraph"
        ? {
            ...block,
            segments: block.segments.map((segment) =>
              "figure" in segment && segment.figure.text === "0.62%"
                ? { figure: { ...segment.figure, check: "held" as const } }
                : segment,
            ),
          }
        : block,
    ),
    number_check: {
      matched: 5,
      total: 6,
      mismatches: [{ figure: "0.62%", source_value: "0.64%" }],
    },
  },
  steps: [
    regulatorDesk.steps[0] ?? step("drafted", "done", null),
    step("checked", "failed", "2026-11-18T04:22:00Z", {
      line: "5 of 6 figures match the source rows",
    }),
    ...regulatorDesk.steps.slice(2),
  ],
  allowed_actions: ["reject", "edit"],
  withheld_actions: [
    {
      action: "approve",
      code: "figure_held",
      reason: "A figure doesn't match its source rows.",
      required_roles: [],
    },
  ],
};

const fallback: Reply = {
  ...regulatorDesk,
  draft: {
    ...regulatorDesk.draft,
    body: [],
    fallback: {
      sentence:
        "CellScribe couldn't write this reply so every figure matches; here are the facts.",
      facts: regulatorDesk.figures.map(({ label, value, unit, fact_id }) => ({
        label,
        value,
        unit,
        fact_id,
      })),
    },
  },
};

const unsafeHtml: Reply = {
  ...regulatorDesk,
  message: {
    ...regulatorDesk.message,
    body: { format: "html", content: unsafeEmail },
  },
};

const editedByYou = step("edited", "done", "2026-11-18T05:30:00Z", {
  by_name: YOU.name,
  by_you: true,
});

const edited: Reply = {
  ...regulatorDesk,
  version: 2,
  draft: {
    ...regulatorDesk.draft,
    written_by: { kind: "person", name: YOU.name, user_id: YOU.id },
    written_at: "2026-11-18T05:30:00Z",
  },
  steps: regulatorDesk.steps.flatMap((each) =>
    each.kind === "drafted" ? [each, editedByYou] : [each],
  ),
};

export const repliesFixtures = {
  regulatorDesk,
  regulatorDeskSent: sentAt(regulatorDesk, AT_0814),
  sending: deliveryState(regulatorDesk, AT_0814, "sending"),
  sendFailed: deliveryState(regulatorDesk, AT_0814, "failed"),
  rejected: rejectedAt(regulatorDesk, AT_0814, "needs a person to answer"),
  expired: expiredAt(regulatorDesk, "2026-11-18T05:30:00Z"),
  figureHeld,
  fallback,
  partial: {
    ...regulatorDesk,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
      day: "2026-11-17",
    },
  },
  edited,
  unsafeHtml,
  complaintRiverside,
  complaintRiversideForYou,
  complaintUnassigned,
  analysisHeld,
  southRegionSent: southRegion,
} satisfies Record<string, Reply>;

export type ReplyFixture = keyof typeof repliesFixtures;
// The replies of F5 §6: the regulator desk in each state, held figure, fallback, partial, edited and unsafe forms, and two more of E7.
