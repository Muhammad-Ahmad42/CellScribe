"use client";

import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { infoGlyph } from "@/components/ui/icons";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import { type LineContext, personName } from "../lib/recipient-list-lines";
import type { ListRow } from "../schemas/recipient-list-admin-schema";

type RecipientListBannerProps = {
  rows: ListRow[];
  canManage: boolean;
  context: LineContext;
  onOpen: (listId: string) => void;
};

export function RecipientListBanner({
  rows,
  canManage,
  context,
  onOpen,
}: RecipientListBannerProps) {
  const { words } = context;
  if (!canManage) {
    return (
      <ViewOnlyBanner lead={words.viewOnly.lead}>
        {words.viewOnly.line}
      </ViewOnlyBanner>
    );
  }
  const waiting = rows.filter((row) =>
    row.pending_change?.allowed_actions.includes("approve"),
  );
  const first = waiting[0];
  if (!first?.pending_change) return null;
  const { one, other } = words.waiting;
  return (
    <Banner tone="info" compact icon={infoGlyph}>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span>
          <strong className="font-semibold">
            {pluralTemplate({ one, other }, waiting.length)}
          </strong>{" "}
          {fillTemplate(words.waiting.line, {
            name: personName(first.pending_change.proposed_by, context),
            list: first.name,
          })}
        </span>
        <Button
          kind="tertiary"
          size="sm"
          aria-label={fillTemplate(words.waiting.reviewName, {
            list: first.name,
          })}
          onClick={() => onOpen(first.id)}
        >
          {words.waiting.review}
        </Button>
      </span>
    </Banner>
  );
}
// J11's banner slot (J11 §8): View only without the manage capability, else the changes waiting for this person with "Review the change".
