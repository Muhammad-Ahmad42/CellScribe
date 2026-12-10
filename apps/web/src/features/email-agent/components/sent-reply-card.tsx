import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import { SentEmailRun } from "./sent-email-run";
import { SentReleasePill } from "./sent-release-pill";
import { SentSubject } from "./sent-subject";

type SentReplyCardProps = { row: SentRowView; words: SentWords };

export function SentReplyCard({ row, words }: SentReplyCardProps) {
  const { card } = words;
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <SentSubject row={row} />
        </span>
        <time
          dateTime={row.sent.at}
          className="text-secondary whitespace-nowrap tabular-nums"
        >
          {row.sent.text}
        </time>
      </span>
      <span>
        <SentReleasePill release={row.release} />
      </span>
      <span className="text-secondary">
        {fillTemplate(card.to, { to: row.to.full })}
      </span>
      {row.approver ? (
        <span className="text-secondary">
          {fillTemplate(card.approvedBy, { name: row.approver })}
        </span>
      ) : null}
      {row.thread ? <span className="text-secondary">{row.thread}</span> : null}
      <SentEmailRun row={row} words={words} className="w-full" />
    </Card>
  );
}
// One sent reply on a phone (F6 §10): subject and time, the release pill, recipients, approver, thread and a full-width "Email run".
