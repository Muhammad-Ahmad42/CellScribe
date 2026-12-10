"use client";

import { useRef, useState } from "react";

import { asAppError } from "@/lib/errors";
import { saveFile } from "@/lib/files/save-file";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { SessionWords } from "../lib/session-words";
import { exportSession } from "../store/field-session-store";

type ExportInput = {
  workspaceId: string;
  sessionId: string;
  code: string;
  day: string;
  arriving: boolean;
  words: SessionWords;
  onHeard: (line: string) => void;
};

export function useSessionExport(input: ExportInput) {
  const { workspaceId, sessionId, code, day, arriving, words, onHeard } = input;
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const run = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      saveFile(await exportSession(workspaceId, sessionId));
      const message = arriving
        ? words.toasts.downloadedPartial
        : fillTemplate(words.toasts.downloaded, { code, day });
      show({ tone: "status", message });
      onHeard(message);
    } catch (failure) {
      const error = asAppError(failure);
      if (error.kind === "rate_limited") {
        const seconds = String(error.retryAfter ?? 0);
        const message = fillTemplate(words.toasts.rateLimited, { seconds });
        show({ tone: "alert", message });
        return;
      }
      show({
        tone: "alert",
        message: words.toasts.failed,
        action: { label: words.toasts.retry, onAct: () => void run() },
      });
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { busy, run: () => void run() };
}
// "Download the results" (K14 §7): the workbook saved through lib/files once at a time, its toast and line, or its failure toast.
