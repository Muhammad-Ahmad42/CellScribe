"use client";

import { useEffect, useEffectEvent, useState } from "react";

import type { AppError } from "@/lib/errors";
import { pluralTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { AuditWords } from "../lib/audit-words";

type Held = { key: string; message: string };

export function useAuditAnnouncement(
  total: number | null,
  key: string,
  words: AuditWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (total === null) return held?.message ?? "";
  if (!held) {
    setHeld({ key, message: "" });
    return "";
  }
  if (held.key === key) return held.message;
  const message = pluralTemplate(words.foot.showing, total);
  setHeld({ key, message });
  return message;
}

export function useAuditMoreToast(
  error: AppError | null,
  words: AuditWords,
  onRetry: () => void,
) {
  const { show } = useToast();
  const tell = useEffectEvent((failure: AppError) => {
    show({
      tone: "alert",
      message: words.foot.moreFailed,
      action: { label: words.foot.retry, onAct: onRetry },
      retryAfter: failure.retryAfter ?? undefined,
    });
  });
  useEffect(() => {
    if (error) tell(error);
  }, [error]);
}
// J14's polite line after a filter change (nothing on the first load) and the alert toast when "Show more events" fails (J14 §7, §12).
