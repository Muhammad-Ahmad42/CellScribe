"use client";

import { Banner } from "@/components/ui/banner";
import { circlePauseGlyph, infoGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import { DataSourcesGatedLink } from "./data-sources-gated-link";

type MailboxBannerProps = {
  workspaceId: string;
  source: Source;
  address: string;
  words: DataSourcesWords;
};

export function DataSourcesMailboxBanner(props: MailboxBannerProps) {
  const { workspaceId, source, address, words } = props;
  const allowlist = useCan("agent_settings.read");
  const mailbox = words.mailbox;
  if (source.paused_at) {
    return (
      <Banner compact icon={circlePauseGlyph}>
        <strong className="font-semibold">{mailbox.pausedLead}</strong>{" "}
        {mailbox.paused}
      </Banner>
    );
  }
  const waiting = source.last_file === null;
  const lead = waiting ? mailbox.connectLead : mailbox.allowlistLead;
  const text = waiting
    ? fillTemplate(mailbox.connect, { address })
    : mailbox.allowlist;
  const href = hrefFor(
    "settings.emailAgent",
    { workspaceId },
    { tab: "senders" },
  );
  return (
    <Banner compact icon={infoGlyph}>
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span>
          <strong className="font-semibold">{lead}</strong> {text}
        </span>
        <DataSourcesGatedLink
          allowed={allowlist}
          href={href}
          label={mailbox.openAllowlist}
          reason={words.linkWithheld}
        />
      </span>
    </Banner>
  );
}
// The mailbox's compact banner (J7 §8): paused, connect the OSS while no file came, or the allowlist, with "Open the allowlist".
