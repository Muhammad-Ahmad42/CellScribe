"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatClock } from "@/lib/format";

import type { OverviewWords } from "../lib/overview-words";

type MailboxLastEmailProps = {
  at: string | null;
  zone: string;
  words: OverviewWords;
};

export function MailboxLastEmail({ at, zone, words }: MailboxLastEmailProps) {
  if (!at) return <>{words.mailbox.noEmail}</>;
  const time = formatClock(at, zone);
  const name = fillTemplate(words.mailbox.lastEmailName, { time, zone });
  return (
    <DeferredTooltip content={name}>
      <span
        tabIndex={0}
        className="rounded-sm tabular-nums focus-visible:focus-ring"
      >
        <time dateTime={at} aria-hidden="true">
          {time}
        </time>
        <VisuallyHidden>{name}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// F1's "Last email" value (F1 §12): the clock time in the workspace zone, with a tooltip and an accessible name that name the zone.
