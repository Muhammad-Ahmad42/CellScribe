import {
  circleCheckGlyph,
  circleXGlyph,
  type Glyph,
  lockGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate, inSentence } from "@/lib/format";

import type { Complaint } from "../schemas/complaint-schema";
import type { ComplaintWords } from "./complaints-words";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

export interface ComplaintBannerForm {
  tone: "info" | "success" | "warning" | "critical";
  icon: Glyph;
  lead: TimedLine;
  rest: TimedLine;
}

export interface ApprovalRule {
  rule: string;
  approver: string;
}

const form = (
  tone: ComplaintBannerForm["tone"],
  icon: Glyph,
  lead: TimedLine,
  rest: TimedLine,
): ComplaintBannerForm => ({ tone, icon, lead, rest });

function waitingForm(
  complaint: Complaint,
  rule: ApprovalRule,
  words: ComplaintWords,
) {
  const { banner } = words.reply;
  const lead = plainLine(fillTemplate(banner.waitingLead, { rule: rule.rule }));
  const { approval } = complaint;
  const rest =
    complaint.state === "waiting_for_approval" && approval
      ? timedLine(banner.waitingOthers, approval.requested_at, {
          approver: inSentence(rule.approver),
        })
      : plainLine(words.view.banner.nothingSent);
  return form("info", lockGlyph, lead, rest);
}

export function complaintBannerOf(
  complaint: Complaint,
  rule: ApprovalRule | null,
  words: ComplaintWords,
): ComplaintBannerForm | null {
  const { banner } = words.view;
  const { approval, state } = complaint;
  if (state === "failed") {
    return form(
      "critical",
      circleXGlyph,
      plainLine(banner.failedLead),
      plainLine(banner.failed),
    );
  }
  if (state === "returned" && approval) {
    const name = approval.decided_by?.name ?? "";
    const reason = approval.reason_label ?? "";
    const lead = plainLine(fillTemplate(banner.returnedLead, { name, reason }));
    return form(
      "warning",
      triangleAlertGlyph,
      lead,
      plainLine(banner.returned),
    );
  }
  if (state === "sent" && approval) {
    const at =
      complaint.sent_at ?? approval.decided_at ?? approval.requested_at;
    const name = approval.decided_by?.name ?? "";
    const lead = timedLine(banner.sentLead, at, { name });
    return form("success", circleCheckGlyph, lead, plainLine(""));
  }
  return rule ? waitingForm(complaint, rule, words) : null;
}
// F8's release banner by the complaint's state (F8 §8): waiting or nothing sent yet, returned, sent, or the checks that couldn't finish.
