"use client";

import { Icon } from "@/components/ui/icon";
import { fileSpreadsheetGlyph } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { fillTemplate } from "@/lib/format";

import type { RowView } from "../lib/upload-view";
import type { UploadRowWords } from "../lib/upload-words";
import type { UploadRow } from "../store/upload-rows";
import { UploadFileName } from "./upload-file-name";
import { type RowHandlers, UploadRowAction } from "./upload-row-action";
import { UploadRowStatus } from "./upload-row-status";

type UploadProgressRowProps = RowHandlers & {
  row: UploadRow;
  view: RowView;
  workspaceId: string;
  words: UploadRowWords;
};

export function UploadProgressRow(props: UploadProgressRowProps) {
  const { row, view, words } = props;
  const { progress, line, action } = view;
  return (
    <li
      data-row={row.key}
      className="grid grid-cols-[var(--spacing-icon-xl)_minmax(0,1fr)] gap-3 border-t border-glass-line py-3 first:border-t-0"
    >
      <Icon
        glyph={fileSpreadsheetGlyph}
        size="lg"
        className="text-text-muted"
      />
      <div className="flex min-w-0 flex-col gap-stack-tight">
        <UploadFileName name={row.name} size={view.size} />
        {row.replaces ? (
          <span className="text-meta text-text-muted">
            {fillTemplate(words.replaces, { file: row.replaces.fileName })}
          </span>
        ) : null}
        {progress ? (
          <Progress
            value={progress.value}
            label={fillTemplate(words.progress, { name: row.name })}
            aria-valuetext={progress.text ?? undefined}
          />
        ) : null}
        {line ? (
          <span className="text-meta text-text-muted">{line}</span>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <UploadRowStatus view={view} />
          {action ? (
            <UploadRowAction
              {...props}
              from={null}
              action={action}
              rowKey={row.key}
              name={row.name}
            />
          ) : null}
        </div>
      </div>
    </li>
  );
}
// One row of O11 (O11 §4): the file icon, the name and size, the bar while it moves, the line, then its state and its one action.
