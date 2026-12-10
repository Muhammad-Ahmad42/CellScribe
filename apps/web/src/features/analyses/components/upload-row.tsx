"use client";

import { Icon } from "@/components/ui/icon";
import { fileSpreadsheetGlyph } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { fillTemplate } from "@/lib/format";

import type { RowView } from "../lib/upload-view";
import type { UploadRowWords } from "../lib/upload-words";
import type { UploadRow as Row } from "../store/upload-rows";
import { UploadFileName } from "./upload-file-name";
import { type RowHandlers, UploadRowAction } from "./upload-row-action";
import { UploadRowStatus } from "./upload-row-status";

type UploadRowProps = RowHandlers & {
  row: Row;
  view: RowView;
  workspaceId: string;
  from: string | null;
  words: UploadRowWords;
};

export function UploadRow(props: UploadRowProps) {
  const { row, view, words } = props;
  const { progress, line, action } = view;
  return (
    <li
      data-row={row.key}
      className="col-span-full grid min-h-control-touch grid-cols-subgrid items-center gap-y-2 py-2"
    >
      <Icon
        glyph={fileSpreadsheetGlyph}
        size="lg"
        className="text-text-muted"
      />
      <div className="flex min-w-0 flex-col gap-1">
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
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2 tablet:col-span-1 tablet:justify-end">
        <UploadRowStatus view={view} />
        {action ? (
          <UploadRowAction
            {...props}
            action={action}
            rowKey={row.key}
            name={row.name}
          />
        ) : null}
      </div>
    </li>
  );
}
// One row of E3's list (E3 §4, §8): the file icon, the name and size over its bar or line, then its state and its one action.
