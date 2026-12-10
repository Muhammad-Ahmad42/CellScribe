"use client";

import { Card } from "@/components/ui/card";
import { squareCheckGlyph } from "@/components/ui/icons";
import { NotificationsTrigger } from "@/features/account";
import { ApprovalsNavItem } from "@/features/approvals";
import { Gate } from "@/lib/permissions";

import type { DataPageWords } from "./data-words";
import { FactRow } from "./fact-row";
import { useCountReads } from "./use-count-reads";

interface CountsCardProps {
  workspaceId: string;
  words: DataPageWords;
}

export function CountsCard({ workspaceId, words }: CountsCardProps) {
  const approvalsReads = useCountReads("approvals", workspaceId);
  const unreadReads = useCountReads("unread", workspaceId);
  const w = words.data.counts;
  return (
    <Card padding="screen" className="flex flex-col gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {w.heading}
      </h2>
      <div className="flex items-center gap-3">
        <Gate capability="approvals.read">
          <ApprovalsNavItem
            href="#approvals"
            label={w.approvals}
            icon={squareCheckGlyph}
            words={words.counts.approvals}
            className="grow"
          />
        </Gate>
        <NotificationsTrigger words={words.counts.notifications} />
      </div>
      <dl className="m-0 flex flex-col gap-2">
        <FactRow term={w.approvalsReads}>{approvalsReads}</FactRow>
        <FactRow term={w.unreadReads}>{unreadReads}</FactRow>
      </dl>
    </Card>
  );
}
// The data page's counts: the Approvals item, shown only with approvals.read, the bell, and how many answers each store has read.
