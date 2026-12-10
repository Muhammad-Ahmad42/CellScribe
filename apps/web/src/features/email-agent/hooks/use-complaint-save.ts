"use client";

import { useMemo, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { createVersionPin } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ReplyWords } from "../lib/reply-words";
import { saveProblem, type SaveProblem } from "../lib/save-problem";
import type { ComplaintStore } from "../store/complaint-store";
import { saveComplaintDraft } from "../store/complaint-actions";

export function useComplaintSave(
  store: ComplaintStore,
  workspaceId: string,
  words: ReplyWords,
  announce: (message: string) => void,
) {
  const { show } = useToast();
  const pin = useMemo(() => createVersionPin(store), [store]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<SaveProblem>(null);
  const save = async (text: string): Promise<boolean> => {
    setSaving(true);
    const outcome = await saveComplaintDraft(store, workspaceId, text, {
      version: pin.version(),
    });
    setSaving(false);
    if (!outcome.ok) {
      setProblem(saveProblem(outcome.error, words));
      if (outcome.error.status === 412) await pin.advance();
      if (outcome.error.status === 403) await store.getState().refresh();
      return false;
    }
    const check = outcome.data?.draft?.number_check;
    show({ tone: "status", message: words.editor.saved });
    if (check?.total) {
      const { matched, total } = check;
      announce(fillTemplate(words.editor.savedAnnounce, { matched, total }));
    }
    return true;
  };
  return { saving, problem, setProblem, save, hold: pin.hold };
}
// Saves F8's edit (F8 §7, §8): If-Match is the version the text was opened on, moved on only once the 412 banner has shown.
