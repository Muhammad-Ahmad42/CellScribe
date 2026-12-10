"use client";

import { useRef, useState } from "react";

export function useInviteOpener() {
  const header = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [opened, setOpened] = useState(false);
  const close = (sent: boolean) => {
    setOpened(false);
    const from = sent ? null : trigger.current;
    requestAnimationFrame(() =>
      (from?.isConnected ? from : header.current)?.focus(),
    );
  };
  return {
    opened,
    header,
    open(from: HTMLElement | null) {
      trigger.current = from;
      setOpened(true);
    },
    close: () => close(false),
    sent: () => close(true),
  };
}
// Opens O12 and returns focus when it closes (B6 §12): to the button that opened it, or to the header's after a send.
