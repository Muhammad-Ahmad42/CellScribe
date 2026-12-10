"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { hrefFor } from "@/lib/navigation";
import type { ReadView } from "@/lib/reads";
import { useCan } from "@/lib/session";

import type { OverviewWords } from "../lib/overview-words";
import type { EmailSummary } from "../schemas/email-summary-schema";
import type { MailboxPage } from "../schemas/mailbox-schema";
import { AgentLevelBanner } from "./agent-level-banner";
import { AgentLevelRow } from "./agent-level-row";
import { MailboxRows } from "./mailbox-rows";
import { OverviewLink } from "./overview-link";

type MailboxAgentCardProps = {
  workspaceId: string;
  zone: string;
  words: OverviewWords;
  access: AccessWords;
  summary: ReadView<EmailSummary>;
  mailboxes: ReadView<MailboxPage>;
  canSources: boolean;
};

export function MailboxAgentCard(props: MailboxAgentCardProps) {
  const { workspaceId, zone, words, access, summary, mailboxes, canSources } =
    props;
  const headingId = useId();
  const canSettings = useCan("agent_settings.read");
  const { resource, retry } = mailboxes;
  const level = summary.resource.data?.autonomy;
  const failed = canSources && resource.status === "error";
  const mailbox = resource.data ? (resource.data.data[0] ?? null) : undefined;
  const params = { workspaceId };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.mailbox.title}
        </h2>
        {failed ? (
          <PartError
            nested
            title={words.mailbox.error}
            error={resource.error}
            access={access}
            onRetry={retry}
          />
        ) : null}
        <dl className="flex flex-col">
          {canSources && !failed ? (
            <MailboxRows mailbox={mailbox} zone={zone} words={words} />
          ) : null}
          <AgentLevelRow summary={summary} words={words} />
        </dl>
        {canSources && mailbox === null ? (
          <p className="text-meta text-text-muted">{words.mailbox.none}</p>
        ) : null}
        {level ? <AgentLevelBanner level={level} words={words.level} /> : null}
        <div className="flex flex-wrap gap-2">
          <OverviewLink
            href={hrefFor("settings.emailAgent", params)}
            allowed={canSettings}
            className="-ms-3"
          >
            {words.mailbox.settings}
          </OverviewLink>
          <OverviewLink
            href={hrefFor("settings.dataSources", params)}
            allowed={canSources}
            className="-ms-3"
          >
            {words.mailbox.sources}
          </OverviewLink>
        </div>
      </section>
    </Card>
  );
}
// F1's "Mailbox and agent" card (F1 §4): the mailbox rows, the agent level with its banner, and links to the settings and data sources.
