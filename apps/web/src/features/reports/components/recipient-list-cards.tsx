"use client";

import { Button } from "@/components/ui/button";
import { fillTemplate, zoneOffset } from "@/lib/format";

import type { LineContext } from "../lib/recipient-list-lines";
import type { ListRow } from "../schemas/recipient-list-admin-schema";
import { RecipientListCard } from "./recipient-list-card";

type RecipientListCardsProps = {
  rows: ListRow[];
  total: number;
  context: LineContext;
  hasMore: boolean;
  loadingMore: boolean;
  onShowMore: () => void;
  onOpen: (listId: string) => void;
};

export function RecipientListCards(props: RecipientListCardsProps) {
  const { rows, total, context, hasMore, loadingMore } = props;
  const { words, zone, now } = context;
  return (
    <section
      aria-labelledby="recipient-lists-head"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="recipient-lists-head" className="text-card-heading ground-text">
          {fillTemplate(words.head, { total })}
        </h2>
        <span className="text-mark text-text-muted">
          {fillTemplate(words.zoneHint, {
            zone,
            offset: zoneOffset(zone, now),
          })}
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.id}>
            <RecipientListCard
              row={row}
              context={context}
              onOpen={props.onOpen}
            />
          </li>
        ))}
      </ul>
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          className="self-start"
          loading={loadingMore}
          onClick={props.onShowMore}
        >
          {words.showMore}
        </Button>
      ) : null}
    </section>
  );
}
// J11's lists (J11 §4 item 4): the head with the count and the zone, a card per list, and "Show more lists" while another page exists.
