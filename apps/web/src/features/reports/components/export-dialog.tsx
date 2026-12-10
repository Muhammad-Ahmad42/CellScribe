"use client";

import { useId, useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Dialog } from "@/components/overlays/dialog";
import { Button } from "@/components/ui/button";
import { downloadGlyph } from "@/components/ui/icons";

import {
  type ExportChoice,
  type ExportTarget,
  useReportExport,
} from "../hooks/use-report-export";
import type { ReportsWords } from "../lib/reports-words";
import { ExportBanner } from "./export-banner";
import { ExportFormatFields } from "./export-format-fields";

export type ExportDialogProps = {
  target: ExportTarget;
  initial: ExportChoice;
  words: ReportsWords;
  access: AccessWords;
  onClose: () => void;
};

export function ExportDialog({
  target,
  initial,
  words,
  access,
  onClose,
}: ExportDialogProps) {
  const text = words.export;
  const fields = useRef<HTMLFieldSetElement>(null);
  const noteId = useId();
  const { choice, setChoice, status, sending, blocked, submit, cancel } =
    useReportExport(target, initial, words.download, onClose);
  const pdf = choice.format === "pdf";
  const actions = (
    <div className="flex gap-2 max-tablet:w-full max-tablet:flex-col">
      <Button onClick={cancel}>{text.cancel}</Button>
      <Button
        kind="primary"
        icon={downloadGlyph}
        loading={sending}
        aria-disabled={blocked ? true : undefined}
        aria-describedby={blocked ? noteId : undefined}
        onClick={() => void submit()}
      >
        {pdf ? text.downloadPdf : text.downloadExcel}
      </Button>
    </div>
  );
  return (
    <Dialog
      open
      onOpenChange={(next) => !next && cancel()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        fields.current?.querySelector<HTMLElement>("input:checked")?.focus();
      }}
      title={text.title}
      description={target.title}
      closeLabel={text.close}
      actions={actions}
    >
      <ExportBanner
        id={noteId}
        status={status}
        format={choice.format}
        words={text}
        access={access}
      />
      <ExportFormatFields
        ref={fields}
        words={text}
        format={choice.format}
        theme={choice.theme}
        disabled={sending}
        onFormat={(format) => setChoice({ ...choice, format })}
        onTheme={(theme) => setChoice({ ...choice, theme })}
      />
      <span role="status" className="sr-only">
        {sending ? (pdf ? text.preparingPdf : text.preparingExcel) : null}
      </span>
    </Dialog>
  );
}
// O9 (Export): a form dialog of 460 with Format radios and the PDF look; the download waits in the primary, a failure shows in its banner.
