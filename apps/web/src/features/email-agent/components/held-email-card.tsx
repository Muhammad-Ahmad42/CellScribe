"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { shieldAlertGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import { heldLabelId } from "../hooks/held-focus";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantineItem } from "../schemas/quarantine-schema";
import { HeldCardSubject } from "./held-card-subject";
import { HeldReasonPills } from "./held-reason-pills";

type HeldEmailCardProps = {
  item: QuarantineItem;
  words: QuarantineWords;
  zone: string;
  now: number;
  selected: boolean;
  onSelect: (id: string) => void;
};

export function HeldEmailCard(props: HeldEmailCardProps) {
  const { item, words, selected, onSelect } = props;
  const address = displayName(item.from.address);
  const first = item.reasons[0];
  return (
    <Card
      asChild
      padding="compact"
      tone={selected ? "accent" : "default"}
      className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
    >
      <article
        aria-labelledby={heldLabelId(item.id)}
        aria-current={selected ? "true" : undefined}
      >
        <IconTile icon={shieldAlertGlyph} />
        <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
          <HeldReasonPills reasons={item.reasons} words={words} />
          <HeldCardSubject {...props} />
        </div>
        <div className="flex shrink grow-0 basis-approval-why flex-col gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
          <span className="text-label tracking-label text-text-muted">
            {words.card.why}
          </span>
          <span>{first ? words.sentences[first] : null}</span>
        </div>
        <Button
          size="sm"
          className="max-tablet:w-full"
          aria-label={fillTemplate(words.card.reviewName, { address })}
          onClick={() => onSelect(item.id)}
        >
          {words.card.review}
        </Button>
      </article>
    </Card>
  );
}
// One held email's card (F7 §4.1): its tile, reasons, subject, why it's held and Review; the selected card takes the accent border.
