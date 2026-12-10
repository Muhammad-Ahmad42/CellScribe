import { Card } from "@/components/ui/card";
import { fillWords } from "@/lib/approvals";
import { inSentence } from "@/lib/format";

import { itemLabel, waitingOf } from "../lib/approval-text";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { ItemSubLine } from "./item-sub-line";
import { SpokenTime } from "./spoken-time";

type WaitingForOthersCardsProps = {
  words: ApprovalWords;
  items: readonly Approval[];
  label: string;
  now: number;
};

export function WaitingForOthersCards({
  words,
  items,
  label,
  now,
}: WaitingForOthersCardsProps) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3 tablet:hidden">
      {items.map((item) => {
        const waiting = waitingOf(words.time, item.requested_at, now);
        return (
          <Card
            asChild
            key={item.id}
            padding="compact"
            className="flex flex-col gap-1"
          >
            <li>
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">
                  {itemLabel(words.types, item)}
                </span>
                <SpokenTime
                  dateTime={waiting.iso}
                  shown={waiting.short}
                  spoken={fillWords(words.card.waiting, { time: waiting.long })}
                  className="text-secondary text-text-muted tabular-nums"
                />
              </span>
              <ItemSubLine item={item} words={words} />
              <span className="text-secondary">
                {fillWords(words.others.waitingForName, {
                  approver: inSentence(item.approver_label),
                })}
              </span>
              <span className="text-secondary text-text-muted">{item.why}</span>
            </li>
          </Card>
        );
      })}
    </ul>
  );
}
// Waiting for others on a phone (E7 §10): one card per row, the item with its waiting time, the sub-line, who it waits for and why.
