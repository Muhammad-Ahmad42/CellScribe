"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { messageSquareGlyph } from "@/components/ui/icons";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { mergeClasses } from "@/lib/styling/variants";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintListItem } from "../schemas/complaint-schema";
import { ComplaintCardMeta } from "./complaint-card-meta";
import { ComplaintStatePill } from "./complaint-pills";
import { ComplaintVerdictLine } from "./complaint-verdict-line";

export const complaintTitleId = (id: string) => `complaint-title-${id}`;

type ComplaintCardProps = {
  item: ComplaintListItem;
  words: ComplaintWords;
  workspaceId: string;
  zone: string;
  now: number;
  userId: string | null;
};

export function ComplaintCard(props: ComplaintCardProps) {
  const { item, words, workspaceId } = props;
  const titleId = complaintTitleId(item.id);
  const href = hrefFor(
    "emailAgent.complaints",
    { workspaceId },
    { complaint: item.id },
  );
  return (
    <Card
      asChild
      padding="compact"
      className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
    >
      <article aria-labelledby={titleId}>
        <IconTile icon={messageSquareGlyph} />
        <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-label tracking-label text-text-muted">
              {words.card.label}
            </span>
            <ComplaintStatePill state={item.state} words={words} size="sm" />
          </span>
          <Link
            id={titleId}
            href={href}
            className={mergeClasses(
              TOUCH_AREA,
              "self-start rounded-sm font-semibold text-text no-underline wrap-anywhere hover:underline focus-visible:focus-ring",
            )}
          >
            {item.label}
          </Link>
          <ComplaintCardMeta {...props} />
        </div>
        <ComplaintVerdictLine item={item} words={words} />
        <div className="ms-auto flex max-tablet:ms-0 max-tablet:basis-full">
          <Button asChild size="sm" className="max-tablet:grow">
            <Link
              href={href}
              aria-label={fillTemplate(words.card.openName, {
                place: item.label,
              })}
            >
              {words.card.open}
            </Link>
          </Button>
        </div>
      </article>
    </Card>
  );
}
// One complaint's card (F8 §4.1): its tile, state, place as a link, meta, verdict, and "Open", in E7's item card.
