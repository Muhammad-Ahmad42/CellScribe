"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import type { FileFormatsBodyState } from "../hooks/use-file-formats-body";
import { targetOptions } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { SourceTab } from "../schemas/column-map-schema";
import { ColumnMappingFrame } from "./column-mapping-frame";
import { ColumnMappingPanel } from "./column-mapping-panel";

type FileFormatsMappingProps = {
  workspaceId: string;
  tabs: readonly SourceTab[];
  tab: SourceTab;
  body: FileFormatsBodyState;
  unmappedOnly: boolean;
  words: FileFormatsWords;
  access: AccessWords;
  onSource: (sourceId: string, dirty: boolean) => void;
  onShow: (value: string) => void;
};

export function FileFormatsMapping(props: FileFormatsMappingProps) {
  const { workspaceId, tab, body, words, access } = props;
  const { form, save } = body;
  const shown = form.shown ? form.issues : null;
  const panel = (
    <ColumnMappingPanel
      {...{ workspaceId, tab, words, access }}
      resource={body.mapRead.resource}
      keys={form.values.columns}
      options={targetOptions(body.kpis, words.targets)}
      errors={{ ...shown?.rows, ...save.rowErrors }}
      formLine={shown?.form ?? null}
      readOnly={!body.access.canMap}
      zone={body.zone}
      unmappedOnly={props.unmappedOnly}
      onShow={props.onShow}
      onChange={form.setTarget}
      onRetry={body.mapRead.retry}
    />
  );
  return (
    <ColumnMappingFrame
      label={words.sources}
      tabs={props.tabs}
      sourceId={tab.id}
      panel={panel}
      onSource={(sourceId) => props.onSource(sourceId, form.dirty)}
    />
  );
}
// J8's mapping part (J8 §4): the frame with its source tabs and the shown source's columns, their drafts, rules and errors.
