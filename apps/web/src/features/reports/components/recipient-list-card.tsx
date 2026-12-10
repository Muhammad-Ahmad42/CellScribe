"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { clockGlyph, globeGlyph, usersGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import { type LineContext, memberLine } from "../lib/recipient-list-lines";
import type { ListRow } from "../schemas/recipient-list-admin-schema";
import { RecipientListLastChange } from "./recipient-list-last-change";

type RecipientListCardProps = {
  row: ListRow;
  context: LineContext;
  onOpen: (listId: string) => void;
};

export const listTitleId = (listId: string) => `recipient-list-${listId}`;

export function RecipientListCard({
  row,
  context,
  onOpen,
}: RecipientListCardProps) {
  const { card, waiting } = context.words;
  const titleId = listTitleId(row.id);
  const reviewable = row.pending_change?.allowed_actions.includes("approve");
  const external = row.audience === "external";
  return (
    <Card
      asChild
      padding="compact"
      className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
    >
      <article aria-labelledby={titleId}>
        <IconTile icon={usersGlyph} />
        <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-label tracking-label text-text-muted">
              {external ? card.external : card.internal}
            </span>
            {external ? (
              <Pill size="sm" tone="warning" icon={globeGlyph}>
                {card.outside}
              </Pill>
            ) : null}
            {row.pending_change ? (
              <Pill size="sm" tone="neutral" icon={clockGlyph}>
                {card.changeWaiting}
              </Pill>
            ) : null}
          </span>
          <a
            id={titleId}
            href={`?list=${encodeURIComponent(row.id)}`}
            title={row.name}
            className="truncate font-semibold text-text underline-offset-2 hover:underline focus-visible:focus-ring"
            onClick={(event) => {
              event.preventDefault();
              onOpen(row.id);
            }}
          >
            {row.name}
          </a>
          <span className="text-secondary text-text-muted tabular-nums">
            {memberLine(row, context)}
          </span>
        </div>
        <RecipientListLastChange row={row} context={context} />
        <div className="ms-auto flex gap-2 max-tablet:ms-0 max-tablet:basis-full max-tablet:flex-col">
          <Button
            size="sm"
            aria-label={fillTemplate(card.openName, { list: row.name })}
            onClick={() => onOpen(row.id)}
          >
            {card.open}
          </Button>
          {reviewable ? (
            <Button
              size="sm"
              kind="primary"
              aria-label={fillTemplate(waiting.reviewName, { list: row.name })}
              onClick={() => onOpen(row.id)}
            >
              {waiting.review}
            </Button>
          ) : null}
        </div>
      </article>
    </Card>
  );
}
// One list's card (J11 §4 item 5), E7's item card: the tile, kind and pills, the name link, the meta line, its last change, its actions.
