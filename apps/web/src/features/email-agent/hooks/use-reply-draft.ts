"use client";

import { useState } from "react";

import { useDraft } from "@/lib/drafts";
import { useUnsaved } from "@/lib/unsaved";

import { plainTextOf } from "../lib/plain-text";
import { replyDraftSchema } from "../schemas/reply-edit-schema";
import type { Reply } from "../schemas/reply-schema";

export function useReplyDraft(reply: Reply) {
  const draft = useDraft(`reply ${reply.id}`, replyDraftSchema);
  const [text, setText] = useState<string | null>(null);
  const [opened, setOpened] = useState({
    text: "",
    version: 0,
    changed: false,
  });
  useUnsaved(text !== null && text !== opened.text);
  const open = (): boolean => {
    if (text !== null) return opened.changed;
    const from = plainTextOf(reply.draft.body);
    const kept = draft.saved;
    const changed = kept !== null && kept.version !== reply.version;
    setOpened({ text: from, version: reply.version, changed });
    setText(kept?.text ?? from);
    return changed;
  };
  const change = (next: string) => {
    setText(next);
    draft.keep({ text: next, version: opened.version });
  };
  const clear = () => {
    setText(null);
    draft.drop();
  };
  return { text, open, change, clear };
}
// What the person typed in F5's editor (P35): kept after Cancel and as a draft with its version, held by the guard while it differs.
