"use client";

import { ActionButton } from "@/components/ui/action-button";
import { downloadGlyph } from "@/components/ui/icons";

import type { useAuditExport } from "../hooks/use-audit-export";
import type { AuditWords } from "../lib/audit-words";

type ExportAuditButtonProps = {
  words: AuditWords;
  exporter: ReturnType<typeof useAuditExport>;
  ready: boolean;
  total: number;
};

export function ExportAuditButton(props: ExportAuditButtonProps) {
  const { words, exporter, ready, total } = props;
  const { busy } = exporter;
  return (
    <ActionButton
      allowed={ready && total > 0}
      reason={ready ? words.export.none : undefined}
      icon={downloadGlyph}
      loading={busy}
      className="max-tablet:w-full"
      onClick={() => {
        if (!busy) exporter.run();
      }}
    >
      {busy ? words.export.busy : words.export.label}
    </ActionButton>
  );
}
// J14's "Export the list" (J14 §7): secondary with its download icon, busy while it runs, disabled with its reason when nothing matches.
