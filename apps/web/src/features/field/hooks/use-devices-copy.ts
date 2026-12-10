"use client";

import { useState } from "react";

import type { DevicesWords } from "../lib/devices-words";

type Copied = "idle" | "copied" | "failed";

export function useDevicesCopy(words: DevicesWords["code"]) {
  const [state, setState] = useState<Copied>("idle");
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  const said = { idle: "", copied: words.copied, failed: words.copyFailed };
  return { copied: state === "copied", said: said[state], copy };
}
// Copies the one-time code to the clipboard (J16 §7): the icon turns to a check and a live line says so, or says to select the code.
