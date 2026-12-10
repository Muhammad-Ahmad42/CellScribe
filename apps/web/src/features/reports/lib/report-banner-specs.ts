import {
  circleXGlyph,
  clockGlyph,
  type Glyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate, formatClock, formatShortDay } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { ReportRead } from "../schemas/report-schema";
import type { PreviewWords } from "./report-preview-words";

export type BannerSpec = {
  key: string;
  tone: "info" | "warning" | "critical";
  icon: Glyph;
  lead?: string;
  body: string;
  link?: { label: string; href: string };
};

export type BannerAccess = {
  approvals: boolean;
  analyses: boolean;
  jobs: boolean;
  loads: boolean;
};

type Context = {
  workspaceId: string;
  zone: string;
  words: PreviewWords["banners"];
  can: BannerAccess;
};

function waiting(report: ReportRead, cx: Context): BannerSpec {
  const { words } = cx;
  const time = formatClock(report.waiting_since ?? report.created_at, cx.zone);
  const you = report.approval?.waiting_for_you ?? false;
  const list = report.recipient_list?.name ?? words.recipients;
  const lead = you ? words.waitingYou : words.waitingOther;
  const line = you ? words.waitingYouLine : words.waitingOtherLine;
  return {
    key: "waiting",
    tone: "info",
    icon: clockGlyph,
    lead: fillTemplate(lead, { approver: report.approver_label ?? "", time }),
    body: fillTemplate(line, { list }),
    link: cx.can.approvals
      ? {
          label: words.openApprovals,
          href: hrefFor("approvals.queue", { workspaceId: cx.workspaceId }),
        }
      : undefined,
  };
}

function decided(report: ReportRead, cx: Context): BannerSpec | null {
  const { approval } = report;
  const { words } = cx;
  if (approval?.status === "expired") {
    return {
      key: "decided",
      tone: "info",
      icon: clockGlyph,
      body: words.expired,
    };
  }
  if (approval?.decision !== "rejected") return null;
  const name = approval.decided_by?.name ?? "";
  const time = approval.decided_at
    ? formatClock(approval.decided_at, cx.zone)
    : "";
  const reason = approval.reason_label;
  const template = reason ? words.rejected : words.rejectedNoReason;
  const body = fillTemplate(template, { name, time, reason: reason ?? "" });
  return { key: "decided", tone: "info", icon: circleXGlyph, body };
}

function analysisLink(report: ReportRead, cx: Context) {
  if (!cx.can.analyses || !report.run_id) return undefined;
  const runId = report.run_id;
  const href = hrefFor("analyses.results", {
    workspaceId: cx.workspaceId,
    runId,
  });
  return { label: cx.words.openAnalysis, href };
}

function failure(report: ReportRead, cx: Context): BannerSpec | null {
  const { words } = cx;
  const failed = report.failure;
  if (report.status !== "failed" || !failed) return null;
  if (failed.stage === "build") {
    return {
      key: "build",
      tone: "critical",
      icon: circleXGlyph,
      lead: words.buildFailedLead,
      body: failed.reason,
      link: analysisLink(report, cx),
    };
  }
  const at = fillTemplate(words.deliveryAt, {
    time: formatClock(failed.at, cx.zone),
  });
  return {
    key: "delivery",
    tone: "critical",
    icon: circleXGlyph,
    lead: words.deliveryLead,
    body: `${failed.reason} · ${at}`,
    link: cx.can.jobs
      ? {
          label: words.openQueue,
          href: hrefFor("emailAgent.jobs", { workspaceId: cx.workspaceId }),
        }
      : undefined,
  };
}

function partial(report: ReportRead, cx: Context): BannerSpec | null {
  const { words } = cx;
  const mark = report.partial;
  if (!mark) return null;
  const body =
    "files_loaded" in mark
      ? fillTemplate(words.partialFiles, {
          loaded: mark.files_loaded,
          expected: mark.files_expected,
          day: formatShortDay(report.period.to),
        })
      : fillTemplate(words.partialDays, {
          partial: mark.days_partial,
          days: mark.days,
        });
  const loadId = "load_id" in mark ? mark.load_id : null;
  const link =
    cx.can.loads && loadId
      ? {
          label: words.openDataHealth,
          href: hrefFor("analyses.dataHealth", {
            workspaceId: cx.workspaceId,
            loadId,
          }),
        }
      : undefined;
  return {
    key: "partial",
    tone: "warning",
    icon: triangleAlertGlyph,
    lead: words.partialLead,
    body,
    link,
  };
}

export function bannersOf(report: ReportRead, cx: Context): BannerSpec[] {
  const { words } = cx;
  const specs: (BannerSpec | null)[] = [];
  if (report.status === "generating") {
    specs.push({
      key: "generating",
      tone: "info",
      icon: infoGlyph,
      lead: words.generatingLead,
      body: words.generating,
    });
  }
  if (report.status === "waiting_for_approval") specs.push(waiting(report, cx));
  specs.push(decided(report, cx), failure(report, cx));
  if (report.status !== "generating" && report.data_changed_after_sending) {
    specs.push({
      key: "changed",
      tone: "warning",
      icon: triangleAlertGlyph,
      lead: words.changedLead,
      body: words.changed,
      link: analysisLink(report, cx),
    });
  }
  specs.push(partial(report, cx));
  return specs.filter((spec): spec is BannerSpec => spec !== null);
}
// The banners G2 shows under its header (G2 §8): waiting, decided, failed, changed and partial, each with its words and its gated link.
