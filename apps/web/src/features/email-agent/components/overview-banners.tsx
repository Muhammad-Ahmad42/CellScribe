"use client";

import { hrefFor } from "@/lib/navigation";

import { mailboxBanner, staleBanner } from "../lib/overview-banners";
import type { OverviewWords } from "../lib/overview-words";
import type { EmailSummary } from "../schemas/email-summary-schema";
import type { Mailbox } from "../schemas/mailbox-schema";
import { OverviewBanner } from "./overview-banner";

type OverviewBannersProps = {
  workspaceId: string;
  zone: string;
  words: OverviewWords;
  summary: EmailSummary | null;
  mailbox: Mailbox | undefined;
  canSources: boolean;
};

export function OverviewBanners(props: OverviewBannersProps) {
  const { workspaceId, zone, words, summary, mailbox, canSources } = props;
  const sources = canSources
    ? hrefFor("settings.dataSources", { workspaceId })
    : null;
  const own = canSources ? mailboxBanner(mailbox, words, zone) : null;
  const stale = summary ? staleBanner(summary.stale, words, zone) : null;
  if (!own && !stale) return null;
  return (
    <div className="flex flex-col gap-3">
      {own ? <OverviewBanner banner={own} href={sources} /> : null}
      {stale ? <OverviewBanner banner={stale} href={sources} /> : null}
    </div>
  );
}
// F1's banner slot (F1 §4): the mailbox's banner and the stale banner, linking to data sources for who may open them.
