"use client";

import { ActionButton } from "@/components/ui/action-button";
import { downloadGlyph } from "@/components/ui/icons";

import type { SentWords } from "../lib/sent-replies-words";

type ExportRepliesButtonProps = {
  words: SentWords;
  allowed: boolean;
  pending: boolean;
  onExport: () => void;
};

export function ExportRepliesButton(props: ExportRepliesButtonProps) {
  const { words, allowed, pending, onExport } = props;
  return (
    <ActionButton
      kind="secondary"
      icon={downloadGlyph}
      allowed={allowed}
      reason={words.export.empty}
      loading={pending}
      onClick={onExport}
    >
      {pending ? words.export.busy : words.export.button}
    </ActionButton>
  );
}
// F6's "Export the list" (F6 §7): secondary with a download icon, "Exporting…" while busy, disabled with its reason when nothing matches.
