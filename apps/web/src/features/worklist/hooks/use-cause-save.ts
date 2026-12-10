"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import type { CauseLabelRequest } from "../lib/worklist-types";
import type { useIssue } from "./use-issue";

export type SaveStatus =
  { kind: "idle" } | { kind: "sending" } | { kind: "failed"; error: AppError };

type SaveOptions = {
  label: ReturnType<typeof useIssue>["label"];
  cell: string;
  onSaved: () => void;
};

const IDLE: SaveStatus = { kind: "idle" };

export function useCauseSave({ label, cell, onSaved }: SaveOptions) {
  const [status, setStatus] = useState<SaveStatus>(IDLE);
  const { show } = useToast();
  const session = useSessionActions();
  const send = async (body: CauseLabelRequest, done: string) => {
    if (status.kind === "sending") return null;
    setStatus({ kind: "sending" });
    const outcome = await label(body);
    if (!outcome.ok) {
      setStatus({ kind: "failed", error: outcome.error });
      if (outcome.error.kind === "permission") void session.refresh();
      return outcome.error;
    }
    setStatus(IDLE);
    show({ tone: "status", message: fillTemplate(done, { cell }) });
    onSaved();
    return null;
  };
  return { status, send, clear: () => setStatus(IDLE) };
}
// O8's save (O8 §7): one press posts once; a failure keeps the dialog and the answer, a success shows its toast and closes.
