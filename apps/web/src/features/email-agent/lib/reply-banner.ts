import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  lockGlyph,
} from "@/components/ui/icons";
import { fillTemplate, inSentence } from "@/lib/format";

import type { Reply, ReplyApproval } from "../schemas/reply-schema";
import type { ReplyWords } from "./reply-words";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

export interface BannerForm {
  tone: "info" | "success" | "critical";
  icon: Glyph;
  lead: TimedLine;
  rest: TimedLine;
  queue: boolean;
}

type Words = ReplyWords["banner"];

interface Decided {
  reply: Reply;
  words: Words;
  you: boolean;
  name: string;
  at: string;
}

const form = (
  tone: BannerForm["tone"],
  icon: Glyph,
  lead: TimedLine,
  rest: TimedLine,
  queue = false,
): BannerForm => ({ tone, icon, lead, rest, queue });

function rejectedForm({ reply, words, you, name, at }: Decided) {
  const template = you ? words.rejectedLeadYou : words.rejectedLead;
  const reason = reply.approval?.reason_label ?? "";
  const careAgent = reply.kind === "complaint_reply" ? reply.care_agent : null;
  const back = careAgent
    ? ` ${fillTemplate(words.complaintBack, { careAgent })}`
    : "";
  return form(
    "info",
    circleXGlyph,
    timedLine(template, at, { name, reason }),
    plainLine(`${words.rejected}${back}`),
  );
}

function sentForm({ reply, words, you, name, at }: Decided) {
  const template = you ? words.sentLeadYou : words.sentLead;
  const sentAt = reply.delivery.sent_at ?? at;
  const lead = timedLine(template, sentAt, { name });
  return form("success", circleCheckGlyph, lead, plainLine(words.sent));
}

function failedForm({ words, you, name, at }: Decided) {
  const rest = timedLine(you ? words.failedYou : words.failed, at, { name });
  return form(
    "critical",
    circleXGlyph,
    plainLine(words.failedLead),
    rest,
    true,
  );
}

function sendingForm({ words, you, name, at }: Decided) {
  const template = you ? words.sendingLeadYou : words.sendingLead;
  const lead = timedLine(template, at, { name });
  return form("info", clockGlyph, lead, plainLine(words.sending));
}

function decidedForm(decided: Decided): BannerForm {
  const { approval, delivery } = decided.reply;
  if (approval?.decision === "rejected") return rejectedForm(decided);
  if (delivery.status === "sent") return sentForm(decided);
  if (delivery.status === "failed") return failedForm(decided);
  return sendingForm(decided);
}

function waitingForm(approval: ReplyApproval, words: Words): BannerForm {
  const rule = fillTemplate(words.waitingLead, { rule: approval.rule_label });
  const rest = approval.waiting_for_you
    ? plainLine(words.waitingYou)
    : timedLine(words.waitingOthers, approval.requested_at, {
        approver: inSentence(approval.approver_label),
      });
  return form("info", lockGlyph, plainLine(rule), rest);
}

export function bannerOf(
  reply: Reply,
  userId: string | null,
  words: Words,
): BannerForm | null {
  const { approval } = reply;
  if (!approval) return null;
  if (approval.status === "expired") {
    const lead = plainLine(words.expiredLead);
    return form("info", clockGlyph, lead, plainLine(words.expired));
  }
  if (approval.status === "pending") return waitingForm(approval, words);
  const by = approval.decided_by;
  const you = by !== null && by.id === userId;
  const at = approval.decided_at ?? approval.requested_at;
  return decidedForm({ reply, words, you, name: by?.name ?? "", at });
}
// F5's release banner by the approval and delivery (F5 §8): waiting for you or others, sending, sent, failed, rejected or expired.
