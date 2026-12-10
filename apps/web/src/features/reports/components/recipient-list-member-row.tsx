"use client";

import { Button } from "@/components/ui/button";
import { displayName, fillTemplate } from "@/lib/format";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ExistingRow } from "../schemas/recipient-list-change-schema";

type RecipientListMemberRowProps = {
  row: ExistingRow;
  words: RecipientListWords["form"];
  onToggle: () => void;
};

export function RecipientListMemberRow({
  row,
  words,
  onToggle,
}: RecipientListMemberRowProps) {
  const label = row.remove ? words.keep : words.remove;
  const name = row.remove ? words.keepName : words.removeName;
  return (
    <li className="flex items-center gap-3 border-b border-border py-2 max-tablet:flex-col max-tablet:items-start">
      <span className="flex min-w-0 grow flex-col text-secondary">
        <bdi
          className={
            row.remove
              ? "wrap-anywhere text-text-muted line-through"
              : "wrap-anywhere"
          }
        >
          {row.address}
        </bdi>
        <span className="text-text-muted">
          {row.remove
            ? words.willRemove
            : row.name
              ? displayName(row.name)
              : null}
        </span>
      </span>
      <Button
        kind="tertiary"
        size="sm"
        aria-label={fillTemplate(name, { address: row.address })}
        onClick={onToggle}
      >
        {label}
      </Button>
    </li>
  );
}
// A member already on the list, in J11's form (J11 §4 item 7): its address and name, "Remove", or "Will be removed" with "Keep".
