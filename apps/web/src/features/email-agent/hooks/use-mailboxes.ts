"use client";

import { useEffect } from "react";

import { type ReadView, useRead } from "@/lib/reads";

import type { MailboxPage } from "../schemas/mailbox-schema";
import { mailboxesSource } from "../store/mailboxes-store";

export function useMailboxes(
  workspaceId: string,
  enabled: boolean,
): ReadView<MailboxPage> {
  const view = useRead(mailboxesSource(workspaceId), enabled);
  const { retry } = view;
  useEffect(() => {
    if (!enabled) return;
    const regain = () => {
      if (document.visibilityState === "visible") retry();
    };
    document.addEventListener("visibilitychange", regain);
    return () => document.removeEventListener("visibilitychange", regain);
  }, [enabled, retry]);
  return view;
}
// F1's read of the mailboxes, refetched when the page regains focus.
