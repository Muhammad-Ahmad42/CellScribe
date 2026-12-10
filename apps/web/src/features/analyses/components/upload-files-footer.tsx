"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import { megabytes } from "../lib/file-checks";
import { summarise, totalBytes, waitingRows } from "../lib/upload-summary";
import type { UploadWords } from "../lib/upload-words";
import { isFinished, type UploadRow } from "../store/upload-rows";

type UploadFilesFooterProps = {
  rows: readonly UploadRow[];
  words: UploadWords["footer"];
  onClear: () => void;
  onUpload: () => void;
};

export function UploadFilesFooter({
  rows,
  words,
  onClear,
  onUpload,
}: UploadFilesFooterProps) {
  const waiting = waitingRows(rows).length;
  const summary = summarise(rows);
  const size = megabytes(totalBytes(rows));
  const label = summary.sending
    ? fillTemplate(words.uploading, {
        done: summary.done,
        count: summary.count,
      })
    : waiting > 0
      ? pluralTemplate(words.upload, waiting)
      : words.uploadNone;
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 max-tablet:flex-col-reverse max-tablet:items-stretch">
      {rows.length > 0 ? (
        <span className="text-secondary text-text-muted tabular-nums">
          {pluralTemplate(words.count, rows.length, { size })}
        </span>
      ) : null}
      <div className="ms-auto flex flex-wrap items-center gap-2 max-tablet:ms-0 max-tablet:flex-col-reverse max-tablet:items-stretch">
        {rows.some(isFinished) ? (
          <Button kind="tertiary" onClick={onClear}>
            {words.clear}
          </Button>
        ) : null}
        <ActionButton
          kind="primary"
          allowed={waiting > 0 && !summary.sending}
          reason={summary.sending ? undefined : words.chooseFirst}
          loading={summary.sending}
          onClick={onUpload}
        >
          {label}
        </ActionButton>
      </div>
    </div>
  );
}
// E3's footer (E3 §4, §8): the count and total size, "Clear finished" once a row has finished, and the primary that uploads in order.
