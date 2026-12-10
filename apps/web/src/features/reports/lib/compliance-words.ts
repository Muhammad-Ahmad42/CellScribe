import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const compliancePacksSchema = z.object({
  ...group(["title", "line", "crumbs", "reports", "retry"]).shape,
  errors: group(["list", "pack", "cells", "moreCells", "morePacks"]),
  list: group(["title", "more"]),
  states: group([
    "generating",
    "draft",
    "waiting",
    "sent",
    "rejected",
    "expired",
    "failed",
  ]),
  summary: z.object({
    ...group(["meta", "metaBuilding", "range", "to", "approver"]).shape,
    ...group(["noApprover", "zoneTip", "zoneHidden"]).shape,
    tables: plural,
  }),
  kpis: z.object({
    ...group(["title", "caption", "kpi", "threshold", "result", "gap"]).shape,
    ...group(["status", "atLeast", "atMost", "gapBelow", "gapAbove"]).shape,
    ...group(["gapBelowSpoken", "gapAboveSpoken", "dash", "dashSpoken"]).shape,
    ...group(["phone", "outage", "meets", "below", "not_enough_data"]).shape,
  }),
  cells: z.object({
    ...group(["title", "caption", "kpiGroup", "rank", "cell", "result"]).shape,
    ...group(["drag", "points", "phoneDrag", "more", "none"]).shape,
    showing: plural,
  }),
  note: z.object({
    ...group(["title", "writtenBy", "editedByYou", "check", "dataUsed"]).shape,
    ...group(["notChecked", "nothing", "edit", "save", "cancel", "label"])
      .shape,
    ...group(["help", "missing", "long", "saved", "failed", "changedLead"])
      .shape,
    ...group(["changedKept", "heldLead", "held", "heldReason"]).shape,
  }),
  actions: group(["submit", "approve", "approveName", "reject"]),
  banners: z.object({
    ...group(["waitingLead", "waiting", "draftLead", "draft"]).shape,
    ...group(["rejectedLead", "rejected", "sentLead", "sent"]).shape,
    ...group(["expiredLead", "expired", "generating", "failedLead"]).shape,
    ...group(["failed", "partialLead", "partial", "staleLead", "stale"]).shape,
    ...group(["refresh", "viewOnlyLead", "viewOnly", "changedLead"]).shape,
    ...group(["changed"]).shape,
  }),
  empty: group(["title", "line", "action"]),
  notFound: group(["title", "line"]),
  toasts: z.object({
    ...group(["submitted", "approved", "viewApprovals", "submitFailed"]).shape,
    ...group(["submitTaken", "decideFailed", "decideForbidden"]).shape,
    ...group(["decideTaken", "rateLimited", "object"]).shape,
  }),
  announce: group(["submitted", "approved", "decidedBy", "rejectedBy"]),
});

export type ComplianceWords = z.infer<typeof compliancePacksSchema>;

export function complianceWords(raw: unknown): ComplianceWords {
  return z.object({ "compliance-packs": compliancePacksSchema }).parse(raw)[
    "compliance-packs"
  ];
}
// The words of G3 (G3 §8) from messages/en/reports/compliance-packs.json, checked by Zod.
