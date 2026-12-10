import {
  displayName,
  fillTemplate as fill,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { CompliancePack } from "../schemas/compliance-pack-schema";
import type { ComplianceWords } from "./compliance-words";

export type StateLine = {
  tone: "info" | "warning" | "success" | "critical";
  lead: string | null;
  rest: string;
};

type Banners = ComplianceWords["banners"];

function waiting(pack: CompliancePack, zone: string, b: Banners): StateLine {
  const at = pack.approval?.requested_at ?? pack.built_at ?? 0;
  const approver = displayName(pack.approver_label ?? "");
  return {
    tone: "info",
    lead: fill(b.waitingLead, { approver }),
    rest: fill(b.waiting, { time: formatClock(at, zone) }),
  };
}

function sent(pack: CompliancePack, zone: string, b: Banners): StateLine {
  const at = pack.sent_at ?? pack.approval?.decided_at ?? 0;
  const date = formatInstantDayWithYear(at, zone);
  const recipients = pack.recipients
    .map((each) => displayName(each.label))
    .join(", ");
  const name = displayName(pack.approval?.decided_by?.name ?? "");
  return {
    tone: "success",
    lead: fill(b.sentLead, { date, time: formatClock(at, zone) }),
    rest: fill(b.sent, { recipients, name }),
  };
}

function rejected(pack: CompliancePack, b: Banners): StateLine {
  const name = displayName(pack.approval?.decided_by?.name ?? "");
  const reason = pack.approval?.reason_label ?? "";
  return {
    tone: "warning",
    lead: fill(b.rejectedLead, { name }),
    rest: fill(b.rejected, { reason }),
  };
}

export function stateLine(
  pack: CompliancePack,
  zone: string,
  words: ComplianceWords,
): StateLine {
  const b = words.banners;
  switch (pack.state) {
    case "waiting":
      return waiting(pack, zone, b);
    case "sent":
      return sent(pack, zone, b);
    case "rejected":
      return rejected(pack, b);
    case "draft":
      return { tone: "info", lead: b.draftLead, rest: b.draft };
    case "expired":
      return { tone: "warning", lead: b.expiredLead, rest: b.expired };
    case "generating":
      return { tone: "info", lead: null, rest: b.generating };
    case "failed": {
      const traceId = pack.trace_id ?? "";
      return {
        tone: "critical",
        lead: b.failedLead,
        rest: fill(b.failed, { traceId }),
      };
    }
  }
}
// The line of G3's state banner (G3 §8) for each pack state: its tone, bold lead and the rest, times in the workspace zone.
