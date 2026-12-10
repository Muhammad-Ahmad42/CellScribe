"use client";

import { useRef, useState } from "react";

export function useNewReportOpener() {
  const trigger = useRef<HTMLElement | null>(null);
  const [opened, setOpened] = useState(false);
  const close = (restore: boolean) => {
    setOpened(false);
    if (!restore) return;
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected) trigger.current.focus();
    });
  };
  return {
    opened,
    open(from: HTMLElement | null) {
      trigger.current = from;
      setOpened(true);
    },
    close: () => close(true),
    created: () => close(false),
  };
}
// Opens O10 and returns focus to its trigger when it closes (O10 §12); after a create the page moves focus to the new row instead.
