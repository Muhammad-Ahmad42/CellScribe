import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

import { dateText, roleLine } from "../lib/invitation-text";
import type { PageWords } from "../lib/page-words";
import type { Invitation } from "../schemas/invitation-schema";
import { InvitationStatePill } from "./invitation-state-pill";

type InvitationCardsProps = {
  words: PageWords;
  items: readonly Invitation[];
  zone: string;
  footer: ReactNode;
};

export function InvitationCards({
  words,
  items,
  zone,
  footer,
}: InvitationCardsProps) {
  return (
    <div className="flex flex-col gap-3 tablet:hidden">
      <ul aria-label={words.list} className="flex flex-col gap-3">
        {items.map((item) => (
          <Card
            asChild
            key={item.id}
            padding="compact"
            className="flex flex-col gap-1"
          >
            <li aria-label={item.email}>
              <span className="font-medium wrap-anywhere">{item.email}</span>
              <span className="text-secondary text-text-muted">
                {roleLine(words, item)}
              </span>
              <span className="flex items-center justify-between gap-3">
                <InvitationStatePill
                  state={item.state}
                  label={words.states[item.state]}
                />
                <span className="text-secondary text-text-muted">
                  {dateText(words.dates, item, zone)}
                </span>
              </span>
            </li>
          </Card>
        ))}
      </ul>
      {footer ? <Card padding="compact">{footer}</Card> : null}
    </div>
  );
}
// B6's rows on a phone (B6 §10): one card per invitation, the address wrapping anywhere, the role line, then the pill and the date.
