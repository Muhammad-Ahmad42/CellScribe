import {
  circleXGlyph,
  triangleAlertGlyph,
  userRoundGlyph,
} from "@/components/ui/icons";
import { fillTemplate, formatNumber } from "@/lib/format";

import { type BannerCtx, bannerAt, make } from "./run-banner-form";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

function limitText({ run, words }: BannerCtx) {
  const { tokens_in: tokensIn, tool_calls: calls } = run.budgets;
  const over = tokensIn.used >= tokensIn.limit;
  const template = over ? words.limits.tokensIn : words.limits.toolCalls;
  const count = formatNumber((over ? tokensIn : calls).limit);
  return fillTemplate(template, { count });
}

const critical = (lead: string, rest: string | TimedLine, link?: "queue") =>
  make(
    "critical",
    circleXGlyph,
    plainLine(lead),
    typeof rest === "string" ? plainLine(rest) : rest,
    link,
  );

function stepName({ run, words }: BannerCtx) {
  const key = run.steps.find((each) => each.state === "failed")?.key;
  return key ? words.steps.names[key] : "";
}

export function failed(ctx: BannerCtx) {
  const { run, words } = ctx;
  const { banner } = words;
  const code = run.state_detail.code;
  if (code === "delivery_failed") {
    const attempts = run.delivery.attempts;
    const rest = timedLine(banner.notSent, bannerAt(run), { attempts });
    return critical(banner.notSentLead, rest, "queue");
  }
  if (code === "limit_reached") {
    const limit = limitText(ctx);
    return critical(fillTemplate(banner.limitLead, { limit }), banner.limit);
  }
  if (code === "needs_attention") {
    const lead = plainLine(banner.attentionLead);
    const rest = plainLine(banner.attention);
    return make("warning", triangleAlertGlyph, lead, rest);
  }
  const step = stepName(ctx);
  return critical(fillTemplate(banner.stepLead, { step }), banner.step);
}

function rejected({ run, words, you }: BannerCtx) {
  const approval = run.release?.approval;
  const template = you
    ? words.banner.rejectedLeadYou
    : words.banner.rejectedLead;
  const lead = timedLine(template, approval?.decided_at ?? bannerAt(run), {
    name: approval?.decided_by?.name ?? "",
    reason: approval?.reason_label ?? "",
  });
  return make("info", userRoundGlyph, lead, plainLine(words.banner.rejected));
}

export function handed(ctx: BannerCtx) {
  const { run, words } = ctx;
  const { banner } = words;
  const code = run.state_detail.code;
  const info = (lead: string, rest: string) =>
    make("info", userRoundGlyph, plainLine(lead), plainLine(rest));
  if (code === "observe_level") return info(banner.observeLead, banner.observe);
  if (code === "approval_expired")
    return info(banner.expiredLead, banner.expired);
  if (code === "reply_rejected") return rejected(ctx);
  const rule = run.release?.rule_label ?? "";
  const lead = timedLine(banner.handedLead, bannerAt(run));
  const rest = plainLine(fillTemplate(banner.handed, { rule }));
  return make("info", userRoundGlyph, lead, rest);
}
// F3's banners for a run that ended without a reply: a failed send, step or limit, and the forms of a hand-over.
