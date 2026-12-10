"use client";

import { Banner } from "@/components/ui/banner";
import { circleCheckGlyph } from "@/components/ui/icons";

import { useRecipientListChange } from "../hooks/use-recipient-list-change";
import { closedLine, type LineContext } from "../lib/recipient-list-lines";

type RecipientListClosedProps = {
  workspaceId: string;
  changeId: string;
  context: LineContext;
};

export function RecipientListClosed({
  workspaceId,
  changeId,
  context,
}: RecipientListClosedProps) {
  const { resource } = useRecipientListChange(workspaceId, changeId);
  const change = resource.data;
  const line = change ? closedLine(change, context) : null;
  if (!change || !line) return null;
  if (change.state === "applied") {
    return (
      <Banner tone="success" compact icon={circleCheckGlyph} role="status">
        {line}
      </Banner>
    );
  }
  return (
    <p role="status" className="text-secondary">
      {line}
    </p>
  );
}
// A decided change's line in J11's drawer (J11 §8): approved in a success banner; rejected, expired or withdrawn as a plain line.
