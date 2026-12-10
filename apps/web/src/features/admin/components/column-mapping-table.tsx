"use client";

import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap } from "../schemas/column-map-schema";
import { ColumnMappingRow } from "./column-mapping-row";

type ColumnMappingTableProps = {
  map: ColumnMap;
  keys: readonly string[];
  shown: readonly number[];
  options: { value: string; label: string }[];
  errors: Record<number, string>;
  readOnly: boolean;
  words: FileFormatsWords;
  onChange: (index: number, value: string) => void;
};

const HEAD_PHONE = "max-tablet:hidden";

export function ColumnMappingTable(props: ColumnMappingTableProps) {
  const { map, keys, shown, options, errors, readOnly, words } = props;
  const { mapping } = words;
  const head = (
    <>
      <TableHeadCell className={`ps-card-inline ${HEAD_PHONE}`}>
        {mapping.column}
      </TableHeadCell>
      <TableHeadCell className={HEAD_PHONE}>{mapping.example}</TableHeadCell>
      <TableHeadCell className={HEAD_PHONE}>{mapping.target}</TableHeadCell>
      <TableHeadCell className={HEAD_PHONE}>{mapping.state}</TableHeadCell>
    </>
  );
  const file = map.last_file?.name ?? "";
  return (
    <Table
      framed={false}
      stickyHead
      caption={fillTemplate(mapping.caption, { file })}
      head={head}
    >
      {shown.map((index) => {
        const column = map.columns[index];
        if (!column) return null;
        return (
          <ColumnMappingRow
            key={`${index}:${column.header}`}
            column={column}
            value={keys[index] ?? ""}
            options={options}
            error={errors[index]}
            readOnly={readOnly}
            words={words}
            onChange={(value) => props.onChange(index, value)}
          />
        );
      })}
    </Table>
  );
}
// J8's mapping table (J8 §4): Column, Example, Maps to and State over the rows shown; the header row hidden where rows become cards.
