"use client";

import { useState } from "react";

import { errorCause } from "@/lib/errors";
import {
  type SessionClockReading,
  type SessionRenewal,
  useSessionActions,
  useSessionClock,
  useSessionRenewal,
  useSessionStatus,
} from "@/lib/session";
import { useSignOutFlow } from "@/lib/sign-out";
import { useToast } from "@/lib/toasts";

import {
  countdownStatus,
  type SessionEndingWords,
  timeLeft,
} from "./session-ending-words";

function useLeave(words: SessionEndingWords) {
  const { run } = useSignOutFlow();
  const { show } = useToast();
  const leave = async () => {
    if ((await run()) !== "failed") return;
    const retry = { label: words.retry, onAct: () => void leave() };
    show({ tone: "alert", message: words.signOutFailed, action: retry });
  };
  return () => void leave();
}

function present(
  clock: SessionClockReading,
  renewal: SessionRenewal,
  words: SessionEndingWords,
) {
  const limit = clock.form === "limit";
  const cause = renewal.error ? (errorCause(renewal.error) ?? "server") : null;
  const renewing = renewal.status === "renewing";
  return {
    title: words.title.replace("{time}", timeLeft(clock.secondsLeft ?? 0)),
    line: limit ? words.limitLine : words.idleLine,
    stayLabel: limit ? words.keepWorking : words.stay,
    renewing,
    errorLine: cause ? words.failed[cause] : undefined,
    statusMessage: renewing ? words.renewing : countdownStatus(clock, words),
  };
}

export function useSessionEnding(words: SessionEndingWords) {
  const clock = useSessionClock();
  const renewal = useSessionRenewal();
  const ready = useSessionStatus().status === "ready";
  const { renew } = useSessionActions();
  const [dismissed, setDismissed] = useState(false);
  const [asked, setAsked] = useState(false);
  if (dismissed && clock.form !== "limit") setDismissed(false);
  const open = ready && clock.form !== "none" && !dismissed;
  if (asked && open && renewal.status === "idle") setAsked(false);
  const stay = () => {
    if (clock.form === "limit") return setDismissed(true);
    setAsked(true);
    void renew();
  };
  return {
    open,
    announce: asked && !open && ready ? words.renewed : "",
    ...present(clock, renewal, words),
    stay,
    signOut: useLeave(words),
  };
}
// O14's state from the session store: open at the warning, the count, the idle or limit form, renewing and its failure, and the two exits.
