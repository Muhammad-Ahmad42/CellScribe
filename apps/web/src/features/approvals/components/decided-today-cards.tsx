import { Card } from "@/components/ui/card";
import { fillWords } from "@/lib/approvals";

import { clockOf, itemLabel } from "../lib/approval-text";
import { DecidedBy } from "./decided-by";
import { DecisionPill } from "./decision-pill";
import type { DecidedTodayProps } from "./decided-today-table";

export function DecidedTodayCards(props: DecidedTodayProps) {
  const { words, items, label, zone, userId } = props;
  return (
    <ul aria-label={label} className="flex flex-col gap-3 tablet:hidden">
      {items.map((item) => (
        <Card
          asChild
          key={item.id}
          padding="compact"
          className="flex flex-col items-start gap-2"
        >
          <li>
            <span className="flex w-full items-baseline justify-between gap-3">
              <span className="font-semibold">
                {itemLabel(words.types, item)}
              </span>
              {item.decided_at ? (
                <time
                  dateTime={item.decided_at}
                  className="text-secondary text-text-muted tabular-nums"
                >
                  {clockOf(item.decided_at, zone)}
                </time>
              ) : null}
            </span>
            <DecisionPill item={item} words={words.decided} />
            <span className="text-secondary text-text-muted">
              {item.decided_by ? (
                fillWords(words.decided.byName, {
                  name:
                    item.decided_by.id === userId
                      ? words.decided.you
                      : item.decided_by.name,
                })
              ) : (
                <DecidedBy item={item} userId={userId} words={words.decided} />
              )}
            </span>
          </li>
        </Card>
      ))}
    </ul>
  );
}
// Decided today on a phone (E7 §10): one card per row, the item with its time, the decision's pill and "By {name}".
