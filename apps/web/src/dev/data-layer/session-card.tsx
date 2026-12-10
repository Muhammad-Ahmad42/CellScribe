"use client";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Card } from "@/components/ui/card";
import {
  useMe,
  useSessionActions,
  useSessionStatus,
  useWorkspace,
} from "@/lib/session";

import { causeLine, referenceLine } from "./cause-line";
import type { DataPageWords } from "./data-words";
import { FactRow } from "./fact-row";

interface SessionCardProps {
  workspaceId: string;
  words: DataPageWords;
}

export function SessionCard({ workspaceId, words }: SessionCardProps) {
  const { status, reason, error } = useSessionStatus();
  const { retry } = useSessionActions();
  const me = useMe();
  const workspace = useWorkspace(workspaceId);
  const w = words.data.session;
  if (status === "loading") {
    return <LoadingState label={w.loading} heading={w.heading} />;
  }
  if (status === "error" && error) {
    return (
      <ErrorState
        label={w.heading}
        title={w.errorTitle}
        description={causeLine(error, words.states)}
        retryLabel={words.states.retry}
        onRetry={() => void retry()}
        traceId={referenceLine(error, words.states)}
      />
    );
  }
  const flags = Object.entries(workspace?.flags ?? {})
    .filter(([, on]) => on)
    .map(([name]) => name);
  return (
    <Card padding="screen" className="flex flex-col gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {w.heading}
      </h2>
      <dl className="m-0 flex flex-col gap-2">
        <FactRow term={w.status}>{w.statuses[status] ?? status}</FactRow>
        {reason ? (
          <FactRow term={w.reason}>{w.reasons[reason] ?? reason}</FactRow>
        ) : null}
        <FactRow term={w.person}>{me?.user.display_name}</FactRow>
        <FactRow term={w.workspace}>{workspace?.name ?? w.noWorkspace}</FactRow>
        <FactRow term={w.role}>{workspace?.role}</FactRow>
        <FactRow term={w.flags}>
          {flags.length ? flags.join(", ") : w.noFlags}
        </FactRow>
      </dl>
    </Card>
  );
}
// The data page's session: loading, the error with Retry, or its status, the person, the workspace, the role's text and the flags on.
