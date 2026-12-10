import {
  circleCheckGlyph,
  clockGlyph,
  lockGlyph,
  mailQuestionGlyph,
} from "@/components/ui/icons";
import { fillTemplate, inSentence } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";
import { failed, handed } from "./run-banner-ends";
import {
  type BannerCtx,
  bannerAt,
  make,
  type RunBannerForm,
} from "./run-banner-form";
import type { RunWords } from "./run-words";
import { plainLine, timedLine } from "./timed-line";

export type { RunBannerForm } from "./run-banner-form";

function waiting({ run, words }: BannerCtx) {
  const approval = run.release?.approval;
  const rule = approval?.rule_label ?? "";
  if (approval?.waiting_for_you) {
    const lead = fillTemplate(words.banner.youLead, { rule });
    return make(
      "info",
      lockGlyph,
      plainLine(lead),
      plainLine(words.banner.you),
    );
  }
  const approver = inSentence(approval?.approver_label ?? "");
  const since = approval?.requested_at ?? run.started_at;
  const rest = timedLine(words.banner.others, since, { approver });
  const lead = fillTemplate(words.banner.othersLead, { rule });
  return make("info", lockGlyph, plainLine(lead), rest);
}

function decided({ run, words, you }: BannerCtx, sent: boolean) {
  const approval = run.release?.approval;
  const when = run.delivery.sent_at ?? approval?.decided_at ?? bannerAt(run);
  const name = approval?.decided_by?.name ?? "";
  const banner = words.banner;
  const leads = sent
    ? [banner.sentLeadYou, banner.sentLead]
    : [banner.approvedLeadYou, banner.approvedLead];
  const lead = timedLine(leads[you ? 0 : 1] ?? "", when, { name });
  const rest = plainLine(sent ? banner.sent : banner.approvedSending);
  return sent
    ? make("success", circleCheckGlyph, lead, rest)
    : make("info", clockGlyph, lead, rest);
}

function asked({ run, words }: BannerCtx) {
  const pct = run.classification.confidence?.pct ?? 0;
  const floor = run.classification.floor_pct;
  const rest = fillTemplate(words.banner.asked, { pct, floor });
  const lead = timedLine(words.banner.askedLead, bannerAt(run));
  return make("info", mailQuestionGlyph, lead, plainLine(rest));
}

function own({ run, words }: BannerCtx) {
  const to = run.delivery.to
    .map(({ label }) => (/ team$/i.test(label) ? `the ${label}` : label))
    .join(", ");
  const lead = timedLine(
    words.banner.ownLead,
    run.delivery.sent_at ?? bannerAt(run),
  );
  const rest = fillTemplate(words.banner.own, { to });
  return make("success", circleCheckGlyph, lead, plainLine(rest));
}

function analysisWait({ words, analysis }: BannerCtx) {
  const rest = fillTemplate(words.banner.analysis, { analysis });
  const lead = plainLine(words.banner.analysisLead);
  return make("info", clockGlyph, lead, plainLine(rest), "analysis");
}

export function runBanner(
  run: AgentRun,
  words: RunWords,
  you: boolean,
  analysis: string,
): RunBannerForm | null {
  const ctx = { run, words, you, analysis };
  const { status } = run;
  if (run.waiting_on === "jobs") return analysisWait(ctx);
  if (status === "waiting") return waiting(ctx);
  if (status === "failed") return failed(ctx);
  if (status === "asked_sender") return asked(ctx);
  if (status === "handed_over") return handed(ctx);
  if (run.release?.approval?.decision === "approved") {
    return decided(ctx, run.delivery.status === "sent");
  }
  return status === "sent" ? own(ctx) : null;
}

export const runApproval = (run: AgentRun) => run.release?.approval ?? null;
// F3's banner for a run's outcome (F3 §8): picks the sent, waiting, approved, failed, asked or handed-over form.
