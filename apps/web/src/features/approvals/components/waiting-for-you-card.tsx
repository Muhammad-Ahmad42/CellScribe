"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { useMinuteClock } from "@/lib/clock/use-minute-clock";
import { useCan, useWorkspace } from "@/lib/session";

import { useApprovalList } from "../hooks/use-approval-list";
import { useApprovalsSummary } from "../hooks/use-approvals-summary";
import type { HomeApprovalWords } from "../lib/approval-words";
import { APPROVALS_CARD_SIZE } from "../lib/list-sizes";
import { WaitingForYouBody } from "./waiting-for-you-body";
import { WaitingForYouError } from "./waiting-for-you-error";
import { WaitingForYouFoot } from "./waiting-for-you-foot";
import { WaitingForYouHead } from "./waiting-for-you-head";

export type WaitingForYouCardProps = {
  workspaceId: string;
  words: HomeApprovalWords;
};

const KEY = {
  view: "waiting_for_you",
  type: null,
  limit: APPROVALS_CARD_SIZE,
} as const;

export function WaitingForYouCard({
  workspaceId,
  words,
}: WaitingForYouCardProps) {
  const allowed = useCan("approvals.read", { workspaceId });
  const summary = useApprovalsSummary(allowed);
  const list = useApprovalList(KEY, allowed);
  const now = useMinuteClock();
  const headingId = useId();
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const failed = [summary, list].find(
    ({ resource }) => resource.status === "error",
  );
  const denied = [summary, list].some(
    ({ resource }) => resource.error?.kind === "permission",
  );
  if (!allowed || denied) return null;
  const retry = () => {
    summary.retry();
    list.retry();
  };
  if (failed) {
    return (
      <WaitingForYouError
        words={words}
        error={failed.resource.error}
        onRetry={retry}
      />
    );
  }
  return (
    <Card
      asChild
      tone="tint"
      edge="primary"
      padding="screen"
      className="flex min-h-summary-card-min flex-col gap-card-tight"
    >
      <section aria-labelledby={headingId}>
        <WaitingForYouHead
          id={headingId}
          words={words.home}
          count={summary.resource.data?.waiting_for_you ?? null}
        />
        <WaitingForYouBody
          words={words}
          list={list.resource}
          zone={zone}
          now={now}
        />
        <WaitingForYouFoot workspaceId={workspaceId} words={words.home} />
      </section>
    </Card>
  );
}
// D1 Waiting for you card (D1 §4.2, §8): the count and three oldest items from E7 stores, with its own loading, error and empty forms.
