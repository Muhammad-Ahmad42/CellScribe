"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { SentRowView } from "../lib/sent-reply-row-view";

type SentRecipientsProps = { to: SentRowView["to"] };

export function SentRecipients({ to }: SentRecipientsProps) {
  return (
    <>
      <DeferredTooltip content={to.full}>
        <span
          tabIndex={to.truncated ? 0 : undefined}
          className="block truncate rounded-sm focus-visible:focus-ring"
        >
          {to.text}
        </span>
      </DeferredTooltip>
      {to.sub ? (
        <span className="block text-meta text-text-muted tabular-nums">
          {to.sub}
        </span>
      ) : null}
    </>
  );
}
// A sent reply's recipients (F6 §4): the first two, "+n" for more with a tooltip listing all, and "{count} people" under a list.
