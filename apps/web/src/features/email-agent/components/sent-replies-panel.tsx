"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";
import { useCan, useFlag, useMe } from "@/lib/session";

import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import type { useSentReplies } from "../hooks/use-sent-replies";
import type { useSentRepliesQuery } from "../hooks/use-sent-replies-query";
import { useSentAnnouncement } from "../hooks/use-sent-announcement";
import { sentRowOf } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import { sentListKey } from "../store/sent-replies-store";
import { SentRepliesBody } from "./sent-replies-body";
import { SentRepliesStale } from "./sent-replies-stale";
import { SentRepliesToolbar } from "./sent-replies-toolbar";

type SentRepliesPanelProps = {
  workspaceId: string;
  words: SentWords;
  access: AccessWords;
  clock: ZoneClock;
  exported: string;
  query: ReturnType<typeof useSentRepliesQuery>;
  sent: ReturnType<typeof useSentReplies>;
};

export function SentRepliesPanel(props: SentRepliesPanelProps) {
  const { workspaceId, words, access, clock, exported, query, sent } = props;
  const titleId = useId();
  const userId = useMe()?.user.id ?? null;
  const showKinds = useCan("agent_runs.read");
  const showExternal = useFlag("external_sends");
  const { resource, more } = sent;
  const items = resource.data?.items ?? null;
  const rows = (items ?? []).map((item) =>
    sentRowOf(item, { workspaceId, clock, words, userId }),
  );
  const key = sentListKey(workspaceId, query.filters);
  const heard = useSentAnnouncement(
    items?.length ?? null,
    key,
    exported,
    words,
  );
  useMoreFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: access.retry,
    onRetry: sent.showMore,
  });
  const { view } = query;
  const stale = resource.data?.stale ?? null;
  return (
    <>
      {stale ? <SentRepliesStale {...{ stale, words, clock }} /> : null}
      <Card
        asChild
        padding="none"
        className="flex flex-col overflow-hidden"
        aria-busy={resource.status === "loading" || undefined}
      >
        <section aria-labelledby={titleId}>
          <SentRepliesToolbar
            {...{ titleId, words, clock, showKinds, showExternal }}
            release={view.release}
            kinds={view.kind}
            day={view.day}
            filtered={query.filtered}
            onRelease={query.chooseRelease}
            onKind={query.toggleKind}
            onDay={query.chooseDay}
            onClear={query.clear}
          />
          <SentRepliesBody
            {...{ workspaceId, words, access, resource, rows, more }}
            zone={clock.zone}
            filtered={query.filtered}
            onClear={query.clear}
            onRetry={sent.retry}
            onMore={sent.showMore}
          />
          <p role="status" className="sr-only">
            {heard}
          </p>
        </section>
      </Card>
    </>
  );
}
// F6's frame (F6 §4): the stale banner, the toolbar, the body and the one polite line, around one set of filters.
