"use client";

import { useId } from "react";

import { DockedPanel } from "@/components/overlays/docked-panel";

import { focusAfterRow } from "../lib/row-focus";
import { summarise } from "../lib/upload-summary";
import { rowView } from "../lib/upload-view";
import type { UploadProgressWords } from "../lib/upload-words";
import { isFinished, type UploadRow } from "../store/upload-rows";
import { UploadProgressFoot } from "./upload-progress-foot";
import { UploadProgressRow } from "./upload-progress-row";
import { UploadProgressSummary } from "./upload-progress-summary";

export type UploadProgressPanelProps = {
  workspaceId: string;
  rows: readonly UploadRow[];
  zone: string;
  words: UploadProgressWords;
  expanded: boolean;
  onUploads: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onClose: () => void;
  onClear: () => void;
  onStop: (key: string) => void;
  onRetry: (key: string) => void;
};

const nothing = () => undefined;

export function UploadProgressPanel(props: UploadProgressPanelProps) {
  const { workspaceId, words, zone } = props;
  const listId = useId();
  const rows = props.rows.filter((row) => row.sent);
  const heading = () =>
    document.getElementById(listId)?.closest("section")?.querySelector("h2");
  const stop = (key: string) => {
    focusAfterRow(listId, key, heading);
    props.onStop(key);
  };
  return (
    <DockedPanel
      title={words.panel.title}
      summary={
        <UploadProgressSummary summary={summarise(rows)} words={words.panel} />
      }
      expanded={props.expanded}
      onExpandedChange={props.onExpandedChange}
      expandLabel={words.panel.show}
      collapseLabel={words.panel.hide}
      closeLabel={words.panel.close}
      onClose={props.onClose}
      footer={
        <UploadProgressFoot
          workspaceId={workspaceId}
          words={words.panel}
          finished={rows.some(isFinished)}
          onUploads={props.onUploads}
          onClear={props.onClear}
        />
      }
    >
      <ul id={listId} aria-label={words.panel.list} className="flex flex-col">
        {rows.map((row) => (
          <UploadProgressRow
            key={row.key}
            row={row}
            view={rowView(row, words.rows, zone, true)}
            workspaceId={workspaceId}
            words={words.rows}
            onRemove={nothing}
            onStop={stop}
            onRetry={props.onRetry}
          />
        ))}
      </ul>
    </DockedPanel>
  );
}
// O11 Upload progress (O11 §4): the docked panel with its summary, the files sent in order, and its foot.
