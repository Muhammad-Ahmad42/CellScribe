"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ScrollList } from "@/components/ui/scroll-list";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import { useHeldAnnouncement } from "../hooks/use-held-announcement";
import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import type { useQuarantine } from "../hooks/use-quarantine";
import { HELD_HEADING_ID } from "../hooks/held-focus";
import type { QuarantineWords } from "../lib/quarantine-words";
import { QuarantineListBody } from "./quarantine-list-body";

type QuarantineListProps = {
  words: QuarantineWords;
  access: AccessWords;
  clock: ZoneClock;
  hold: ReturnType<typeof useQuarantine>;
  selected: string | null;
  onSelect: (id: string) => void;
};

export function QuarantineList(props: QuarantineListProps) {
  const { words, access, clock, hold, selected, onSelect } = props;
  const { resource, more } = hold;
  const heard = useHeldAnnouncement(resource.data?.items ?? null, words);
  useMoreFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: words.foot.retry,
    onRetry: hold.showMore,
  });
  const hint = fillTemplate(words.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  const total = resource.data?.total;
  return (
    <section
      aria-labelledby={HELD_HEADING_ID}
      aria-busy={resource.status === "loading" || undefined}
      className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={HELD_HEADING_ID} tabIndex={-1} className="text-section-heading">
          {total === undefined
            ? words.headingBare
            : fillTemplate(words.heading, { count: total })}
        </h2>
        <span className="text-meta text-text-muted">{hint}</span>
      </div>
      <ScrollList label={words.headingBare}>
        <QuarantineListBody
          {...{ words, access, clock, resource, more, selected, onSelect }}
          onRetry={hold.refresh}
          onMore={hold.showMore}
        />
      </ScrollList>
      <p role="status" className="sr-only">
        {heard}
      </p>
    </section>
  );
}
// F7's list column (F7 §4): "Held emails · {total}" with the zone hint, the cards newest first, and the one polite line.
