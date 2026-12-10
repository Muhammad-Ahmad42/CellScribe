"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { mergeClasses } from "@/lib/styling/variants";

import type { OperationsView } from "../hooks/use-operations-address";
import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsEmailsCard } from "./operations-emails-card";
import { OperationsHealthCard } from "./operations-health-card";
import { OperationsRepliesCard } from "./operations-replies-card";
import { OperationsReportsCard } from "./operations-reports-card";
import { OperationsSummary } from "./operations-summary";

type ContentProps = {
  workspaceId: string;
  view: Operations;
  pending: boolean;
  mode: OperationsView;
  onMode: (mode: OperationsView) => void;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function OperationsContent(props: ContentProps) {
  const { workspaceId, view, pending, mode, onMode, words } = props;
  const { access, onRetry } = props;
  const shared = { view, words, access, onRetry };
  return (
    <div
      aria-busy={pending}
      className={mergeClasses(
        "flex flex-col gap-page-region transition-opacity duration-(--dur-fast) motion-reduce:transition-none",
        pending && "opacity-(--opacity-disabled)",
      )}
    >
      <OperationsSummary {...shared} />
      <div className="flex flex-wrap items-stretch gap-4">
        <OperationsEmailsCard {...shared} workspaceId={workspaceId} />
        <aside className="flex min-w-0 grow basis-split-side flex-col gap-4">
          <OperationsRepliesCard {...shared} workspaceId={workspaceId} />
          <OperationsReportsCard {...shared} workspaceId={workspaceId} />
        </aside>
      </div>
      <OperationsHealthCard {...shared} mode={mode} onMode={onMode} />
    </div>
  );
}
// H3's body (H3 §4): the stat cards, Emails by type beside Replies and Reports, then Data health; dimmed and busy while a new period loads.
