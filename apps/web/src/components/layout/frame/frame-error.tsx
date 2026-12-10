"use client";

import { useState } from "react";

import { causeLine, referenceLine } from "@/components/feedback/access-words";
import { ErrorState } from "@/components/feedback/error-state";
import { useRetryWait } from "@/components/feedback/use-retry-wait";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleXGlyph } from "@/components/ui/icons";
import { useSessionActions, useSessionStatus } from "@/lib/session";

import type { FrameWords } from "./frame-words";

export function FrameError({ words }: { words: FrameWords }) {
  const { error } = useSessionStatus();
  const { retry, signOut } = useSessionActions();
  const [signOutFailed, setSignOutFailed] = useState(false);
  const waiting = useRetryWait(error);
  const { access } = words;
  const leave = () => {
    setSignOutFailed(false);
    signOut().catch(() => setSignOutFailed(true));
  };
  return (
    <div className="flex flex-col items-start gap-2">
      {signOutFailed ? (
        <Banner
          tone="critical"
          icon={circleXGlyph}
          role="alert"
          className="self-stretch"
        >
          {words.signOutFailed}
        </Banner>
      ) : null}
      <ErrorState
        title={access.start.errorTitle}
        description={causeLine(error, access)}
        traceId={referenceLine(error, access)}
        retryLabel={access.retry}
        onRetry={() => void retry()}
        retryDisabled={waiting}
        className="self-stretch"
        extra={
          <Button kind="tertiary" size="sm" onClick={leave}>
            {access.signOut}
          </Button>
        }
      />
    </div>
  );
}
// The frame's error form in main (C1 §8): "Couldn't load your workspaces", its cause and reference, Retry after any wait, and Sign out.
