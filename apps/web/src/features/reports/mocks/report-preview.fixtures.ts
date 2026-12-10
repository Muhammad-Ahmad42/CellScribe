import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { ReportRead } from "../schemas/report-schema";
import { REPORT_SHEETS } from "./report-sheets.fixtures";

export const PREVIEW_VARIANT_NAMES = [
  "heldForYou",
  "buildFailed",
  "rejected",
  "expired",
  "noRecipients",
  "noLogo",
  "sheetFails",
] as const;

export type PreviewVariant = (typeof PREVIEW_VARIANT_NAMES)[number];

export const PREVIEW_VARIANTS: readonly string[] = PREVIEW_VARIANT_NAMES;

const RUN_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const APPROVAL_ID = "019a8c43-9d44-7e55-8f66-b077c813d904";

const LOGO = `/v1/workspaces/${NORTH.id}/branding/logo?version=4`;

const approval = (
  patch: Partial<NonNullable<ReportRead["approval"]>>,
): NonNullable<ReportRead["approval"]> => ({
  id: APPROVAL_ID,
  status: "pending",
  decision: null,
  requested_at: "2026-11-18T03:52:00Z",
  waiting_for_you: false,
  decided_by: null,
  decided_at: null,
  reason_label: null,
  allowed_actions: [],
  ...patch,
});

const DECIDER = {
  id: "019a6f21-1111-7e2b-8a51-3b9d2e7c4f10",
  name: "Dana Reed",
};

function whenHeld(read: ReportRead): ReportRead {
  if (read.status !== "waiting_for_approval") return read;
  return { ...read, approval: read.approval ?? approval({}) };
}

const PATCHES: Partial<
  Record<PreviewVariant, (read: ReportRead) => ReportRead>
> = {
  heldForYou: (read) => ({
    ...read,
    status: "waiting_for_approval",
    sent_at: null,
    waiting_since: "2026-11-18T03:52:00Z",
    approver_label: "you",
    approval: approval({
      waiting_for_you: true,
      allowed_actions: ["approve", "reject"],
    }),
  }),
  buildFailed: (read) => ({
    ...read,
    status: "failed",
    sent_at: null,
    built_at: null,
    failed_at: "2026-11-18T03:40:00Z",
    health_score: null,
    health_reason: "not_built",
    failure: {
      stage: "build",
      at: "2026-11-18T03:40:00Z",
      reason: "No analysis for 9 Nov: a file couldn't be read.",
    },
    sheets: [],
    cells: null,
  }),
  rejected: (read) => ({
    ...read,
    status: "built",
    sent_at: null,
    approval: approval({
      status: "decided",
      decision: "rejected",
      decided_by: DECIDER,
      decided_at: "2026-11-18T04:10:00Z",
      reason_label: "figure is wrong",
    }),
  }),
  expired: (read) => ({
    ...read,
    status: "built",
    sent_at: null,
    approval: approval({
      status: "expired",
      decided_at: "2026-11-19T03:52:00Z",
    }),
  }),
  noRecipients: (read) => ({
    ...read,
    kind: "on_demand",
    scope: { kind: "list", cell_count: 12 },
    status: "built",
    sent_at: null,
    recipient_list: null,
    built_at: "2026-11-18T05:05:00Z",
  }),
  noLogo: (read) => ({
    ...read,
    branding: { ...read.branding, logo_url: null },
  }),
};

export function previewReadOf(
  read: ReportRead,
  variant: string | null,
): ReportRead {
  const built =
    read.status === "generating"
      ? { ...read, built_at: null, sheets: [], cells: null }
      : {
          ...read,
          run_id: RUN_ID,
          load_id: LOAD_ID,
          cells: { reported: 956, expected: 956 },
          branding: { display_name: "Sample Telecom", logo_url: LOGO },
          sheets: REPORT_SHEETS.map((sheet) => ({ ...sheet })),
        };
  const patch = PATCHES[variant as PreviewVariant];
  return whenHeld(patch ? patch(built) : built);
}

export function emptyPreviewOf(read: ReportRead): ReportRead {
  const quiet = previewReadOf(read, null);
  return {
    ...quiet,
    counts: { ...quiet.counts, issues: 0, critical: 0, major: 0, minor: 0 },
    sheets: quiet.sheets.map((sheet) => ({ ...sheet, row_count: 0 })),
  };
}

export function partialPreviewOf(read: ReportRead): ReportRead {
  return {
    ...previewReadOf(read, null),
    partial: { files_loaded: 3, files_expected: 4, load_id: LOAD_ID },
  };
}
// G2's report read (G2 §6): the base report with its run, load, cells, branding and sheets, and the variants of §8 that change its state.
