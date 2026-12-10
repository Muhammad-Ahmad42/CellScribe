"use client";

import { useState } from "react";

import { useDraft } from "@/lib/drafts";
import { useUnsaved } from "@/lib/unsaved";

import { plainTextOf } from "../lib/plain-text";
import { replyDraftSchema } from "../schemas/reply-edit-schema";
import type { ComplaintDraft } from "../schemas/complaint-schema";

export function useComplaintDraft(draft: ComplaintDraft | null) {
  const form = draft ? `complaint ${draft.reply_id}` : null;
  const kept = useDraft(form, replyDraftSchema);
  const [text, setText] = useState<string | null>(null);
  const [opened, setOpened] = useState({
    text: "",
    version: 0,
    changed: false,
  });
  const dirty = text !== null && text !== opened.text;
  useUnsaved(dirty);
  const open = (): boolean => {
    if (text !== null) return opened.changed;
    const from = plainTextOf(draft?.body ?? []);
    const saved = kept.saved;
    const version = draft?.version ?? 0;
    const changed = saved !== null && saved.version !== version;
    setOpened({ text: from, version, changed });
    setText(saved?.text ?? from);
    return changed;
  };
  const change = (next: string) => {
    setText(next);
    kept.keep({ text: next, version: opened.version });
  };
  const clear = () => {
    setText(null);
    kept.drop();
  };
  return { text, dirty, open, change, clear };
}
// What the person typed in F8's editor (P35): kept after Cancel and as a draft with its version, held by the guard while it differs.
