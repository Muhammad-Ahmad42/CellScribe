import { RuleRow } from "@/components/ui/rule-row";
import { Skeleton } from "@/components/ui/skeleton";

import type { ApprovalWords } from "../lib/approval-words";
import { AgentLevelBanner } from "./agent-level-banner";

const ROWS = [
  { key: "replies", height: "h-icon-lg" },
  { key: "notes", height: "h-control" },
  { key: "complaints", height: "h-icon-lg" },
  { key: "external", height: "h-icon-lg" },
  { key: "packs", height: "h-icon-lg" },
  { key: "tickets", height: "h-icon-lg" },
  { key: "changes", height: "h-icon-lg" },
];

export function RulesSkeleton({ words }: { words: ApprovalWords["level"] }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-card-tight">
      <div className="flex flex-col">
        {ROWS.map(({ key, height }) => (
          <RuleRow
            key={key}
            item={<Skeleton className={`${height} w-12`} />}
            approver={<Skeleton className={`${height} w-12`} />}
          />
        ))}
      </div>
      <div className="animate-skeleton rounded-md bg-surface-3">
        <div className="invisible">
          <AgentLevelBanner level="advise" words={words} />
        </div>
      </div>
    </div>
  );
}
// The side card while it loads (E7 §8): seven rule rows and the banner's block, each as high as what it stands for.
