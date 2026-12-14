"use client";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { useUploadPage } from "../hooks/use-upload-page";
import { rowView } from "../lib/upload-view";
import type { UploadWords } from "../lib/upload-words";
import { FileDropzone } from "./file-dropzone";
import { UploadFilesFooter } from "./upload-files-footer";
import { UploadRow } from "./upload-row";

type UploadFilesCardProps = {
  page: ReturnType<typeof useUploadPage>;
  workspaceId: string;
  zone: string;
  words: UploadWords;
};

export function UploadFilesCard({
  page,
  workspaceId,
  zone,
  words,
}: UploadFilesCardProps) {
  const { rows, from } = page;
  return (
    <Card
      padding="screen"
      className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3"
    >
      <FileDropzone
        id={page.dropId}
        rows={rows}
        words={words.drop}
        onFiles={page.choose}
      />
      {page.overflow ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="status">
          {words.tooMany}
        </Banner>
      ) : null}
      {rows.length > 0 ? (
        <ul
          id={page.listId}
          aria-label={words.list}
          className="grid grid-cols-[var(--spacing-icon-xl)_minmax(0,1fr)] gap-x-3 tablet:grid-cols-[var(--spacing-icon-xl)_minmax(0,1fr)_auto]"
        >
          {rows.map((row) => (
            <UploadRow
              key={row.key}
              row={row}
              view={rowView(row, words.rows, zone)}
              workspaceId={workspaceId}
              from={from}
              words={words.rows}
              onRemove={page.remove}
              onStop={page.stop}
              onRetry={page.retry}
            />
          ))}
        </ul>
      ) : null}
      <UploadFilesFooter
        rows={rows}
        words={words.footer}
        onClear={page.clear}
        onUpload={page.upload}
      />
    </Card>
  );
}
// E3's files card (E3 §4): the Dropzone, the banner for too many files, the rows in the order chosen, and the footer.
