"use client";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import { draftState } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { MappedColumn } from "../schemas/column-map-schema";
import { ColumnStatePill } from "./column-state-pill";
import { MappingTargetSelect } from "./mapping-target-select";

type ColumnMappingRowProps = {
  column: MappedColumn;
  value: string;
  options: { value: string; label: string }[];
  error?: string;
  readOnly: boolean;
  words: FileFormatsWords;
  onChange: (value: string) => void;
};

const PHONE_CELL = "max-tablet:h-auto max-tablet:border-0 max-tablet:p-0";

export function ColumnMappingRow(props: ColumnMappingRowProps) {
  const { column, value, options, error, readOnly, words } = props;
  const { mapping } = words;
  const example = column.example ?? "—";
  return (
    <TableRow className="max-tablet:grid max-tablet:grid-cols-[1fr_auto] max-tablet:gap-2 max-tablet:border-b max-tablet:border-border max-tablet:p-4">
      <TableCell
        header
        className={`ps-card-inline font-medium whitespace-normal max-tablet:col-start-1 max-tablet:row-start-1 ${PHONE_CELL}`}
      >
        {column.header}
      </TableCell>
      <TableCell
        className={`text-text-muted tabular-nums max-tablet:col-span-2 ${PHONE_CELL}`}
      >
        <span className="max-tablet:hidden">{example}</span>
        <span className="tablet:hidden">
          {fillTemplate(mapping.exampleCard, { value: example })}
        </span>
      </TableCell>
      <TableCell
        className={`w-2/5 whitespace-normal max-tablet:col-span-2 max-tablet:w-full ${PHONE_CELL}`}
      >
        <MappingTargetSelect
          label={fillTemplate(mapping.targetName, { header: column.header })}
          options={options}
          value={value}
          placeholder={mapping.placeholder}
          error={error}
          readOnly={readOnly}
          onChange={props.onChange}
        />
      </TableCell>
      <TableCell
        className={`max-tablet:col-start-2 max-tablet:row-start-1 ${PHONE_CELL}`}
      >
        <ColumnStatePill
          state={draftState(column, value)}
          mappedIn={column.mapped_in_version}
          words={words.states}
        />
      </TableCell>
    </TableRow>
  );
}
// One column on J8 (J8 §4): its header, its first example, its "Maps to" Select and its pill; a card on a phone.
