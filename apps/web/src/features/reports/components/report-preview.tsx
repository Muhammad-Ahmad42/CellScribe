"use client";

import { ReadVisitProvider } from "@/lib/reads";

import {
  ReportPreviewBody,
  type ReportPreviewProps,
} from "./report-preview-body";

export type { ReportPreviewProps };

export function ReportPreview(props: ReportPreviewProps) {
  return (
    <ReadVisitProvider>
      <ReportPreviewBody {...props} />
    </ReadVisitProvider>
  );
}
// G2's page (G2 §4): one read visit around its body, so the report and its parts open once per visit.
