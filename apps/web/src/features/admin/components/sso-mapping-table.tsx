"use client";

import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { SsoForm } from "../hooks/use-sso-form";
import type { SsoMappings } from "../hooks/use-sso-mappings";
import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import { SsoMappingRow } from "./sso-mapping-row";

type SsoMappingTableProps = {
  api: SsoForm;
  settings: SsoSettings;
  mappings: SsoMappings;
  words: SsoWords;
};

const CELL = "max-tablet:hidden";

export function SsoMappingTable(props: SsoMappingTableProps) {
  const { api, settings, mappings, words } = props;
  const text = words.mapping;
  const head = (
    <>
      <TableHeadCell className={CELL}>{text.group}</TableHeadCell>
      <TableHeadCell className={CELL}>{text.role}</TableHeadCell>
      <TableHeadCell className={CELL}>{text.workspace}</TableHeadCell>
      <TableHeadCell className={CELL}>
        <span className="sr-only">{text.actions}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table caption={text.caption} head={head} className="overflow-hidden">
      {mappings.fields.map((row, index) => (
        <SsoMappingRow
          key={row.id}
          {...{ api, settings, index, words }}
          onRemove={mappings.removeAt}
        />
      ))}
    </Table>
  );
}
// J5's mapping table (J5 §4, §6.2): in a card frame, Directory group, Role, Workspace and a remove button, one row per group.
