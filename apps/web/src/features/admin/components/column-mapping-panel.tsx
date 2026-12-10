"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { circleXGlyph } from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";
import { fillTemplate } from "@/lib/format";
import type { Resource } from "@/lib/store";

import { draftState } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap, SourceTab } from "../schemas/column-map-schema";
import { ColumnMappingEmpty } from "./column-mapping-empty";
import { ColumnMappingSkeleton } from "./column-mapping-skeleton";
import { ColumnMappingTable } from "./column-mapping-table";
import { ColumnMappingToolbar } from "./column-mapping-toolbar";

export type ColumnMappingPanelProps = {
  workspaceId: string;
  tab: SourceTab;
  resource: Resource<ColumnMap>;
  keys: readonly string[];
  options: { value: string; label: string }[];
  errors: Record<number, string>;
  formLine: string | null;
  readOnly: boolean;
  zone: string;
  unmappedOnly: boolean;
  words: FileFormatsWords;
  access: AccessWords;
  onShow: (value: string) => void;
  onChange: (index: number, value: string) => void;
  onRetry: () => void;
};

export function ColumnMappingPanel(props: ColumnMappingPanelProps) {
  const { resource, keys, words, access } = props;
  const titleId = useId();
  const map = resource.data;
  if (resource.status === "error") {
    return (
      <PartError
        nested
        title={words.mapping.errorTitle}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (resource.status === "empty") {
    const { workspaceId, tab } = props;
    return <ColumnMappingEmpty {...{ workspaceId, tab }} words={words.empty} />;
  }
  if (!map) return <ColumnMappingSkeleton />;
  const states = map.columns.map((column, index) =>
    draftState(column, keys[index] ?? ""),
  );
  const all = states.map((_, index) => index);
  const unmapped = all.filter((index) => states[index] === "not_mapped");
  const mapped = states.filter((state) => state !== "not_mapped").length;
  return (
    <section
      aria-labelledby={titleId}
      data-mapping=""
      className="flex flex-col"
    >
      <ColumnMappingToolbar
        titleId={titleId}
        map={map}
        zone={props.zone}
        counts={{ all: all.length, unmapped: unmapped.length }}
        unmappedOnly={props.unmappedOnly}
        words={words.mapping}
        onShow={props.onShow}
      />
      {props.formLine ? (
        <p
          role="alert"
          className="flex items-start gap-field-error ps-card-inline pe-4 pb-3 text-meta text-critical"
        >
          <Icon glyph={circleXGlyph} />
          {props.formLine}
        </p>
      ) : null}
      <ColumnMappingTable
        map={map}
        keys={keys}
        shown={props.unmappedOnly ? unmapped : all}
        options={props.options}
        errors={props.errors}
        readOnly={props.readOnly}
        words={words}
        onChange={props.onChange}
      />
      <p className="border-t border-border py-3 ps-card-inline pe-4 text-secondary text-text-muted tabular-nums">
        {fillTemplate(words.mapping.footer, { mapped, total: all.length })}
      </p>
    </section>
  );
}
// J8's panel for one source (J8 §4, §8): toolbar, the cell and date line, the columns and the footer; loading, empty or its error.
