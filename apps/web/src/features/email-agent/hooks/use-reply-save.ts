"use client";

import { useMemo, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { createVersionPin } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ReplyWords } from "../lib/reply-words";
import { saveProblem, type SaveProblem } from "../lib/save-problem";
import { saveReply } from "../store/reply-actions";
import type { ReplyStore } from "../store/reply-store";

export function useReplySave(
  store: ReplyStore,
  workspaceId: string,
  words: ReplyWords,
  announce: (message: string) => void,
) {
  const { show } = useToast();
  const pin = useMemo(() => createVersionPin(store), [store]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<SaveProblem>(null);
  const save = async (text: string): Promise<boolean> => {
    const reply = store.getState().resource.data;
    if (!reply) return false;
    setSaving(true);
    const version = pin.version();
    const outcome = await saveReply(store, workspaceId, reply.id, text, {
      version,
    });
    setSaving(false);
    if (!outcome.ok) {
      setProblem(saveProblem(outcome.error, words));
      if (outcome.error.status === 412) await pin.advance();
      if (outcome.error.status === 403) await store.getState().refresh();
      return false;
    }
    const check = outcome.data?.draft.number_check ?? reply.draft.number_check;
    const { matched, total } = check;
    show({ tone: "status", message: words.editor.saved });
    if (total) {
      announce(fillTemplate(words.editor.savedAnnounce, { matched, total }));
    }
    return true;
  };
  return { saving, problem, setProblem, save, hold: pin.hold };
}
// Saves F5's edit (F5 §7, §8): If-Match is the version the text was opened on, moved on only once the 412 banner has shown.
