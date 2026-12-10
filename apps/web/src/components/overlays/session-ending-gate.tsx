"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";

import { WARNING_SECONDS } from "@/config/session";
import { wakeMotion } from "@/lib/motion/motion-gate";

import { SessionEndRedirect } from "./session-end-redirect";
import type { SessionEndingWords } from "./session-ending-words";
import { useNearSessionEnd } from "./use-near-session-end";

const LEAD_SECONDS = 120;

const LazyHost = dynamic(
  () =>
    import("./session-ending-dialog").then(
      (module) => module.SessionEndingHost,
    ),
  { ssr: false, loading: SessionEndRedirect },
);

export function SessionEndingGate({ words }: { words: SessionEndingWords }) {
  const near = useNearSessionEnd(WARNING_SECONDS + LEAD_SECONDS);
  useEffect(() => {
    if (near) wakeMotion();
  }, [near]);
  return near ? <LazyHost words={words} /> : <SessionEndRedirect />;
}
// O14's mount at the root (P147): only the way to A6 until two minutes before the warning, then the dialog's own code loads.
