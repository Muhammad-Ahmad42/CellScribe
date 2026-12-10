"use client";

import { useEffect, useRef, useState } from "react";

import { SECOND_MS } from "@/config/session";

import type { SsoWords } from "../lib/sso-words";

const CHECK_SECONDS = 2;

export function useSsoCopy(address: string, words: SsoWords["toasts"]) {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setStatus(words.copied);
      clearTimeout(timer.current);
      timer.current = setTimeout(
        () => setCopied(false),
        CHECK_SECONDS * SECOND_MS,
      );
    } catch {
      setStatus(words.copyFailed);
    }
  };
  return { copied, status, copy };
}
// Copies the redirect address (J5 §7): the icon is a check for two seconds and the live region says so, or says to copy it by hand.
