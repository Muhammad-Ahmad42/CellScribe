"use client";

import { useMemo, useState } from "react";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { createVersionPin } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ComplianceWords } from "../lib/compliance-words";
import { saveCoverNote } from "../store/compliance-pack-actions";
import type { PackStore } from "../store/compliance-pack-store";

export type NoteProblem =
  | { kind: "changed" }
  | { kind: "failed"; line: string }
  | { kind: "invalid"; message: string }
  | null;

export type NoteSaveArgs = {
  store: PackStore;
  workspaceId: string;
  words: ComplianceWords;
  access: AccessWords;
  announce: (message: string) => void;
  onSaved: () => void;
};

function problemOf(
  error: AppError,
  words: ComplianceWords,
  access: AccessWords,
): NoteProblem {
  if (error.status === 412) return { kind: "changed" };
  if (error.kind === "validation") {
    const message = error.fields.text?.[0] ?? words.note.missing;
    return { kind: "invalid", message };
  }
  return { kind: "failed", line: causeLine(error, access) };
}

export function useCoverNoteSave(args: NoteSaveArgs) {
  const { store, workspaceId, words, access, announce, onSaved } = args;
  const { show } = useToast();
  const pin = useMemo(() => createVersionPin(store), [store]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<NoteProblem>(null);
  const save = async (body: string) => {
    setSaving(true);
    const outcome = await saveCoverNote(
      store,
      workspaceId,
      body,
      pin.version(),
    );
    setSaving(false);
    if (!outcome.ok) {
      setProblem(problemOf(outcome.error, words, access));
      if (outcome.error.status === 412) await pin.advance();
      return;
    }
    show({ tone: "status", message: words.note.saved });
    const check = outcome.data?.cover_note?.number_check;
    if (check) {
      const { matched, total } = check;
      announce(fillTemplate(words.note.check, { matched, total }));
    }
    onSaved();
  };
  return {
    saving,
    problem,
    hold: pin.hold,
    clear: () => setProblem(null),
    save: (body: string) => void save(body),
  };
}
// Saves G3's cover note (G3 §7, §8): If-Match the version it opened on, moved on after a 412; the toast and the new check announced.
