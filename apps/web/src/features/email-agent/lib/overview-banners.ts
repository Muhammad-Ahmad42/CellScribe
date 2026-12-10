import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { EmailSummary } from "../schemas/email-summary-schema";
import type { Mailbox } from "../schemas/mailbox-schema";
import type { OverviewWords } from "./overview-words";

export type BannerView = {
  tone: "critical" | "warning" | "stale";
  lead: string;
  text: string;
  link: string;
};

export function mailboxBanner(
  mailbox: Mailbox | undefined,
  words: OverviewWords,
  zone: string,
): BannerView | null {
  if (!mailbox || mailbox.state === "connected") return null;
  const time = formatClock(mailbox.state_since, zone);
  const { banners } = words;
  if (mailbox.state === "disconnected") {
    const lead = fillTemplate(banners.disconnectedLead, { time });
    return {
      tone: "critical",
      lead,
      text: banners.disconnected,
      link: banners.sources,
    };
  }
  const lead = fillTemplate(banners.pausedLead, { time });
  return { tone: "warning", lead, text: banners.paused, link: banners.sources };
}

export function staleBanner(
  stale: EmailSummary["stale"],
  words: OverviewWords,
  zone: string,
): BannerView | null {
  if (!stale) return null;
  const { banners } = words;
  const parts = {
    date: formatInstantDayWithYear(stale.last_file_at, zone),
    time: formatClock(stale.last_file_at, zone),
    usual: stale.usual_at ?? "",
  };
  const template = stale.usual_at ? banners.stale : banners.staleNoUsual;
  return {
    tone: "stale",
    lead: banners.staleLead,
    text: fillTemplate(template, parts),
    link: banners.checkSources,
  };
}
// F1's banners as views (F1 §8): the mailbox's disconnected or paused banner and the stale banner, each with its words and link label.
