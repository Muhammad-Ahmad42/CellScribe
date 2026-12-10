"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { externalLinkGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { PlansWords } from "../lib/plans-words";
import type { SubscriptionRead } from "../schemas/plans-schema";

type PaymentCardProps = {
  read: SubscriptionRead;
  notChanged: boolean;
  opening: boolean;
  words: PlansWords;
  onUpdate: () => void;
};

function cardLine(read: SubscriptionRead, words: PlansWords["payment"]) {
  const card = read.subscription?.payment_method;
  if (!card) return words.none;
  const month = String(card.exp_month).padStart(2, "0");
  return fillTemplate(words.card, {
    brand: card.brand,
    last4: card.last4,
    month,
    year: String(card.exp_year),
  });
}

export function PaymentCard({
  read,
  notChanged,
  opening,
  words,
  onUpdate,
}: PaymentCardProps) {
  const text = words.payment;
  const invoiced = read.subscription?.plan.kind === "invoice";
  const reason = read.withheld_actions.find(
    (each) => each.action === "update_card",
  );
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={text.title}>
        <CardHead title={text.title}>
          {invoiced ? null : (
            <ActionButton
              size="sm"
              kind="secondary"
              icon={externalLinkGlyph}
              loading={opening}
              allowed={read.allowed_actions.includes("update_card")}
              reason={reason?.reason}
              aria-label={text.updateName}
              className="max-tablet:w-full"
              onClick={onUpdate}
            >
              {text.update}
            </ActionButton>
          )}
        </CardHead>
        {invoiced ? (
          <>
            <p className="text-secondary">{text.invoiceTitle}</p>
            <p className="text-secondary text-text-muted">{text.invoiceLine}</p>
          </>
        ) : (
          <>
            <p className="text-secondary tabular-nums">
              {cardLine(read, text)}
            </p>
            <p className="text-secondary text-text-muted">{text.note}</p>
          </>
        )}
        {notChanged ? (
          <p role="status" className="text-secondary text-text-muted">
            {text.notChanged}
          </p>
        ) : null}
      </section>
    </Card>
  );
}
// J18's Payment method card (J18 §4, §7): the card line, the note that card details are entered on the provider's page, and Update card.
