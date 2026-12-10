"use client";

import { IconButton } from "@/components/ui/icon-button";
import { copyGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { useCopyHash } from "../hooks/use-copy-hash";
import type { AuditWords } from "../lib/audit-words";
import { AuditDlRow } from "./audit-dl-row";

type AuditHashLineProps = {
  label: string;
  spoken: string;
  hash: string;
  words: AuditWords;
};

export function AuditHashLine(props: AuditHashLineProps) {
  const { label, spoken, hash, words } = props;
  const copy = useCopyHash(words);
  return (
    <AuditDlRow label={label}>
      <span className="flex items-start gap-2">
        <span
          translate="no"
          className="min-w-0 grow font-mono text-code wrap-anywhere"
        >
          {hash}
        </span>
        <IconButton
          size="sm"
          icon={copyGlyph}
          label={fillTemplate(words.drawer.copy, { name: spoken })}
          onClick={() => void copy(hash)}
        />
      </span>
    </AuditDlRow>
  );
}
// One hash in the drawer (J14 §4.3, §12): mono and wrapping, not translated, under its label, with its small copy button.
