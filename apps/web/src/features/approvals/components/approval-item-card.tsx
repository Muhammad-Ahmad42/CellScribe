"use client";

import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { SeverityPill } from "@/components/ui/severity-pill";

import { APPROVAL_TYPES } from "../lib/approval-types";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import {
  ApprovalItemActions,
  type ItemActionsProps,
} from "./approval-item-actions";
import { ApprovalItemMeta } from "./approval-item-meta";
import { ApprovalItemTitle, titleIdOf } from "./approval-item-title";

export type ApprovalItemCardProps = Omit<ItemActionsProps, "item" | "words"> & {
  item: Approval;
  words: ApprovalWords;
  zone: string;
  now: number;
};

export function ApprovalItemCard(props: ApprovalItemCardProps) {
  const { item, words, zone, now, href } = props;
  return (
    <Card
      asChild
      padding="compact"
      className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
    >
      <article aria-labelledby={titleIdOf(item)}>
        <IconTile icon={APPROVAL_TYPES[item.subject_type].icon} />
        <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-label tracking-label text-text-muted">
              {words.types[item.subject_type].one}
            </span>
            {item.severity ? (
              <SeverityPill
                size="sm"
                severity={item.severity}
                words={words.severity}
              />
            ) : null}
          </span>
          <ApprovalItemTitle item={item} href={href} />
          <ApprovalItemMeta item={item} words={words} zone={zone} now={now} />
        </div>
        <div className="flex shrink grow-0 basis-approval-why flex-col gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
          <span className="text-label tracking-label text-text-muted">
            {words.card.whyItWaits}
          </span>
          <span>{item.why}</span>
        </div>
        <ApprovalItemActions {...props} />
      </article>
    </Card>
  );
}

// One card of Waiting for you (E7 §4.2): the type's tile, its label, severity, title link and meta, why it waits, and its actions.
