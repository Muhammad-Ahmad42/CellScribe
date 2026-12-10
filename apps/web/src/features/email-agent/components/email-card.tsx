import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { EmailRowView } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import { EmailStatePill } from "./email-state-pill";
import { EmailSubject } from "./email-subject";

type EmailCardProps = {
  row: EmailRowView;
  words: EmailsWords;
  canOpen: boolean;
};

export function EmailCard({ row, words, canOpen }: EmailCardProps) {
  const { card } = words;
  const confidence = row.confidence.text ?? words.dash;
  const type = fillTemplate(card.type, { type: row.type, confidence });
  const sender = fillTemplate(card.sender, {
    sender: row.sender.name,
    time: row.time,
  });
  const detail = fillTemplate(card.detail, {
    files: row.files.text,
    detail: row.detail.text ?? "",
  });
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <EmailSubject
            row={row}
            canOpen={canOpen}
            reason={words.subject.noAccess}
          />
        </span>
        <EmailStatePill look={row.state} word={row.state.word} />
      </span>
      <span className="text-secondary tabular-nums">{sender}</span>
      <span className="text-secondary">{type}</span>
      <span className="text-secondary tabular-nums">{detail}</span>
    </Card>
  );
}
// One email on a phone (F2 §10): the subject and state pill, then the sender and time, the type and confidence, the files and detail.
