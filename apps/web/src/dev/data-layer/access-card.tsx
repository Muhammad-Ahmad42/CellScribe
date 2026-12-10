"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { Gate } from "@/lib/permissions";
import { useCan } from "@/lib/session";

import type { DataWords } from "./data-words";

export function AccessCard({ words }: { words: DataWords["access"] }) {
  const mayDecide = useCan("approvals.decide.reply");
  return (
    <Card padding="screen" className="flex flex-col items-start gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {words.heading}
      </h2>
      <Gate
        capability="approvals.read"
        fallback={<p className="m-0 text-body text-text">{words.gateHidden}</p>}
      >
        <p className="m-0 text-body text-text">{words.gateShown}</p>
      </Gate>
      <ActionButton
        allowed={mayDecide}
        reason={words.reason}
        kind="primary"
        size="sm"
      >
        {words.decide}
      </ActionButton>
    </Card>
  );
}
// The data page's permissions: a Gate on approvals.read with its fallback, and an ActionButton that explains itself when not allowed.
