"use client";

import { useEffect, useRef, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { ActionButton } from "@/components/ui/action-button";
import { fileTextGlyph } from "@/components/ui/icons";

import type { PreviewPartWords } from "../lib/report-preview-words";
import { ReportExport } from "./report-export";

type ReportExportButtonProps = {
  workspaceId: string;
  reportId: string;
  title: string;
  words: PreviewPartWords;
  access: AccessWords;
  reason?: string;
};

export function ReportExportButton(props: ReportExportButtonProps) {
  const { workspaceId, reportId, title, words, access, reason } = props;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return (
    <>
      <ActionButton
        ref={trigger}
        allowed={reason === undefined}
        reason={reason}
        kind="secondary"
        icon={fileTextGlyph}
        aria-label={words.preview.actions.exportName}
        aria-haspopup="dialog"
        className="max-tablet:w-full"
        onClick={() => setOpen(true)}
      >
        {words.preview.actions.exportPdf}
      </ActionButton>
      <ReportExport
        open={open}
        target={{ workspaceId, reportId, title }}
        words={words.reports}
        access={access}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
// G2's "Export PDF" (G2 §7): opens O9 with PDF and Light chosen, disabled with its reason while the report builds or after it failed.
