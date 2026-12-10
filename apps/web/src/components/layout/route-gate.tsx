"use client";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";

import { AccessSkeleton } from "@/components/feedback/access-skeleton";
import {
  type AccessWords,
  causeLine,
  referenceLine,
} from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { InPlace } from "@/components/feedback/in-place";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import { type NavId, navEntry } from "@/config/navigation";
import { routeAccess, scopeFor, useNavigationAccess } from "@/lib/navigation";
import { useSessionActions, useSessionStatus } from "@/lib/session";

type RouteGateProps = {
  id: NavId;
  page: string;
  words: AccessWords;
  children: ReactNode;
};

export function RouteGate({ id, page, words, children }: RouteGateProps) {
  const entry = navEntry(id);
  const scope = scopeFor(entry, useParams() ?? {});
  const access = useNavigationAccess(scope);
  const { status, error } = useSessionStatus();
  const { retry } = useSessionActions();
  const waiting = useRetryWait(error);
  if (entry.scope === "public") return children;
  if (status === "loading") {
    return <AccessSkeleton label={words.denied.checking} />;
  }
  if (status === "error") {
    return (
      <ErrorState
        title={words.denied.errorTitle}
        description={causeLine(error, words)}
        traceId={referenceLine(error, words)}
        retryLabel={words.retry}
        onRetry={() => void retry()}
        retryDisabled={waiting}
      />
    );
  }
  if (status !== "ready") return null;
  const answer = routeAccess(entry, access);
  if (answer === "allowed") return children;
  const form = entry.scope === "setup" ? "card" : "frame";
  const missing = answer === "missing";
  return <InPlace {...{ missing, words, page, scope, form }} />;
}
// The route guard (06 §3.3): the page once its entry is allowed, else A8 or A9 in its place (B70), the address unchanged.
