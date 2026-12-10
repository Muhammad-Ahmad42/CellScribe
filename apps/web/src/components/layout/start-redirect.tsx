"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { AccessSkeleton } from "@/components/feedback/access-skeleton";
import {
  type AccessWords,
  causeLine,
  referenceLine,
} from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { NoMembershipCard } from "@/components/feedback/no-membership-card";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleXGlyph } from "@/components/ui/icons";
import {
  hrefFor,
  pickWorkspace,
  replaceDocument,
  startTarget,
  useLastWorkspace,
} from "@/lib/navigation";
import { useMe, useSessionActions, useSessionStatus } from "@/lib/session";

import { type ArrivalWords, useArrivalNotice } from "./use-arrival-notice";

type StartRedirectProps = {
  words: AccessWords;
  signOutFailed: string;
  arrival: ArrivalWords;
};

function useLeave() {
  const { signOut } = useSessionActions();
  const [failed, setFailed] = useState(false);
  const leave = () => {
    setFailed(false);
    signOut().then(
      () => replaceDocument(hrefFor("auth.signIn")),
      () => setFailed(true),
    );
  };
  return { failed, leave };
}

export function StartRedirect({
  words,
  signOutFailed,
  arrival,
}: StartRedirectProps) {
  const me = useMe();
  const { status, error } = useSessionStatus();
  const { retry } = useSessionActions();
  const lastId = useLastWorkspace();
  const waiting = useRetryWait(error);
  const { failed, leave } = useLeave();
  const router = useRouter();
  const target = useMemo(
    () => (status === "ready" && me ? startTarget(me, lastId) : null),
    [status, me, lastId],
  );
  const workspace = pickWorkspace(me, null, lastId)?.name ?? null;
  useArrivalNotice(arrival, target !== null, workspace);
  useEffect(() => {
    if (target?.kind === "open") router.replace(target.href);
  }, [target, router]);
  const banner = failed ? (
    <Banner tone="critical" icon={circleXGlyph} role="alert">
      {signOutFailed}
    </Banner>
  ) : null;
  if (status === "error") {
    return (
      <div className="flex w-full max-w-sign-in-card flex-col gap-2">
        {banner}
        <ErrorState
          title={words.start.errorTitle}
          description={causeLine(error, words)}
          traceId={referenceLine(error, words)}
          retryLabel={words.retry}
          onRetry={() => void retry()}
          retryDisabled={waiting}
        />
        <Button kind="tertiary" size="sm" onClick={leave}>
          {words.signOut}
        </Button>
      </div>
    );
  }
  if (target?.kind === "noMembership") {
    return (
      <div className="flex w-full max-w-sign-in-card flex-col gap-2">
        {banner}
        <NoMembershipCard words={words} onSignOut={leave} />
      </div>
    );
  }
  return <AccessSkeleton label={words.start.opening} />;
}
// The start page at / (06 §3.3): the last or first workspace's start route, B1, or A8; signing out leaves by a full load or says it failed.
