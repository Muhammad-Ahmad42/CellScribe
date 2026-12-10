"use client";

import { useEffect, useRef, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { downloadGlyph } from "@/components/ui/icons";

import type { ReportsWords } from "../lib/reports-words";
import { ReportExport } from "./report-export";

type ExportPdfButtonProps = {
  workspaceId: string;
  reportId: string;
  title: string;
  words: ReportsWords;
  access: AccessWords;
};

export function ExportPdfButton({
  workspaceId,
  reportId,
  title,
  words,
  access,
}: ExportPdfButtonProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return (
    <>
      <Button
        ref={trigger}
        kind="secondary"
        size="sm"
        icon={downloadGlyph}
        aria-label={words.export.buttonName}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {words.download.pdf}
      </Button>
      <ReportExport
        open={open}
        target={{ workspaceId, reportId, title }}
        words={words}
        access={access}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
// E6's "PDF" (E6 §7): opens O9 with PDF and Light chosen, in place of downloading at once.
