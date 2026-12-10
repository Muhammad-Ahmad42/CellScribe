"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { zonedDay } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useEmailSummary } from "../hooks/use-email-summary";
import { useMailboxes } from "../hooks/use-mailboxes";
import { lineOf } from "../lib/overview-view";
import type { OverviewWords } from "../lib/overview-words";
import { AgentPagesCard } from "./agent-pages-card";
import { EmailsByTypeCard } from "./emails-by-type-card";
import { MailboxAgentCard } from "./mailbox-agent-card";
import { OutcomesSection } from "./outcomes-section";
import { OverviewBanners } from "./overview-banners";
import { OverviewHeader } from "./overview-header";

export type OverviewPageProps = {
  workspaceId: string;
  words: OverviewWords;
  access: AccessWords;
};

const SIDE =
  "flex min-w-0 grow basis-split-side flex-col gap-4 wide:max-w-list-side-wide";

export function OverviewPage({
  workspaceId,
  words,
  access,
}: OverviewPageProps) {
  const clock = useZoneClock(workspaceId);
  const day = zonedDay(clock.now, clock.zone);
  const summary = useEmailSummary(workspaceId, day);
  const canSources = useCan("sources.read");
  const mailboxes = useMailboxes(workspaceId, canSources);
  const { error, data, status } = summary.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, error, access };
    return <FailedInPlace {...failure} />;
  }
  const scope = { workspaceId, day, zone: clock.zone };
  const mailbox = mailboxes.resource.data?.data[0];
  const line = lineOf(words, clock.now, clock.zone, data ? data.total : null);
  return (
    <>
      <OverviewHeader
        workspaceId={workspaceId}
        words={words}
        line={line}
        loading={!data && status !== "error"}
      />
      <OverviewBanners
        {...{ workspaceId, words, mailbox, canSources }}
        zone={clock.zone}
        summary={data}
      />
      <OutcomesSection
        {...{ workspaceId, day, clock, words, access, summary }}
      />
      <div className="flex flex-wrap items-stretch gap-4">
        <EmailsByTypeCard
          {...{ scope, words, canSources }}
          summary={data}
          failed={status === "error"}
          address={mailbox?.address ?? null}
        />
        <aside className={SIDE}>
          <MailboxAgentCard
            {...{ workspaceId, words, access, summary, mailboxes, canSources }}
            zone={clock.zone}
          />
          <AgentPagesCard workspaceId={workspaceId} words={words} />
        </aside>
      </div>
    </>
  );
}
// F1 Email agent overview (F1 §4): header, banners, outcomes, today by type and side cards; A8 or A9 in place on 403 or 404.
