"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";
import { useCan } from "@/lib/session";

import { useEmailsAnnouncement } from "../hooks/use-emails-announcement";
import type { useEmails } from "../hooks/use-emails";
import type { useEmailsQuery } from "../hooks/use-emails-query";
import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import { rowOf } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import { emailListKey } from "../store/emails-store";
import { EmailsBody } from "./emails-body";
import { EmailsToolbar } from "./emails-toolbar";

type EmailsPanelProps = {
  workspaceId: string;
  words: EmailsWords;
  access: AccessWords;
  clock: ZoneClock;
  query: ReturnType<typeof useEmailsQuery>;
  emails: ReturnType<typeof useEmails>;
};

export function EmailsPanel(props: EmailsPanelProps) {
  const { workspaceId, words, access, clock, query, emails } = props;
  const titleId = useId();
  const canOpen = useCan("agent_runs.read");
  const { resource, more } = emails;
  const items = resource.data?.items ?? null;
  const rows = (items ?? []).map((item) =>
    rowOf(item, workspaceId, clock, words),
  );
  const key = emailListKey(workspaceId, query.filters);
  const heard = useEmailsAnnouncement(items, key, words);
  useMoreFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: words.foot.retry,
    onRetry: emails.showMore,
  });
  const { view } = query;
  return (
    <Card
      asChild
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <EmailsToolbar
          titleId={titleId}
          words={words}
          clock={clock}
          type={view.type}
          state={view.state}
          day={view.day}
          filtered={query.filtered}
          onType={query.chooseType}
          onState={query.chooseState}
          onDay={query.chooseDay}
          onClear={query.clear}
        />
        <EmailsBody
          {...{ workspaceId, words, access, resource, rows, more, canOpen }}
          zone={clock.zone}
          filtered={query.filtered}
          onClear={query.clear}
          onRetry={emails.retry}
          onMore={emails.showMore}
        />
        <p role="status" className="sr-only">
          {heard}
        </p>
      </section>
    </Card>
  );
}
// F2's frame (F2 §4): the toolbar, the body and the one polite line, around one set of filters; the toolbar stays while rows reload.
