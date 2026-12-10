"use client";

import { useState } from "react";

import { fillTemplate, formatClock } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";

type ReportLiveNoticeProps = {
  report: ReportRead;
  zone: string;
  words: PreviewWords["live"];
};

const keyOf = (report: ReportRead) =>
  `${report.status}:${report.failure?.stage ?? ""}`;

function noticeOf(
  prior: string,
  report: ReportRead,
  zone: string,
  words: PreviewWords["live"],
) {
  const key = keyOf(report);
  if (report.status === "sent" && report.sent_at) {
    return fillTemplate(words.sent, {
      time: formatClock(report.sent_at, zone),
    });
  }
  if (key === "failed:build") return words.buildFailed;
  return prior.startsWith("generating") ? words.ready : "";
}

export function ReportLiveNotice({
  report,
  zone,
  words,
}: ReportLiveNoticeProps) {
  const key = keyOf(report);
  const [prior, setPrior] = useState(key);
  const [message, setMessage] = useState("");
  if (key !== prior) {
    setPrior(key);
    setMessage(noticeOf(prior, report, zone, words));
  }
  return (
    <div role="status" className="sr-only">
      {message}
    </div>
  );
}
// G2's live announcement (G2 §12): a change of state is said once, "Report sent at 07:00.", "Report ready." or "Report couldn't be built."
