"use client";

import { useRef, useState } from "react";

import type { UsersConfirmation } from "../components/users-confirm-dialog";

export function useUsersConfirm(onConfirm: (asked: UsersConfirmation) => void) {
  const [asked, setAsked] = useState<UsersConfirmation | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  return {
    asked,
    ask(next: UsersConfirmation, from: HTMLElement) {
      trigger.current = from;
      setAsked(next);
    },
    confirm() {
      const held = asked;
      setAsked(null);
      if (held) onConfirm(held);
    },
    close() {
      setAsked(null);
      const from = trigger.current;
      requestAnimationFrame(() => from?.isConnected && from.focus());
    },
  };
}
// O13 opened from a J3 row (J3 §9): what is being confirmed, the write on confirm, and focus back on the row's button on cancel.
