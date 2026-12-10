import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { ToolView } from "../lib/run-tools";
import type { RunWords } from "../lib/run-words";
import { ToolStatePill } from "./tool-state-pill";

type ToolsTableProps = { tools: readonly ToolView[]; words: RunWords["tools"] };

export function ToolsTable({ tools, words }: ToolsTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell>{columns.tool}</TableHeadCell>
      <TableHeadCell>{columns.access}</TableHeadCell>
      <TableHeadCell>{columns.ranOn}</TableHeadCell>
      <TableHeadCell>{columns.result}</TableHeadCell>
      <TableHeadCell numeric>{columns.time}</TableHeadCell>
      <TableHeadCell>{columns.state}</TableHeadCell>
    </>
  );
  return (
    <Table
      density="compact"
      caption={words.caption}
      minWidth="signature-table"
      head={head}
      className="max-tablet:hidden"
    >
      {tools.map((tool) => (
        <TableRow key={tool.key}>
          <TableCell className="font-medium whitespace-normal">
            {tool.name}
          </TableCell>
          <TableCell>{tool.access}</TableCell>
          <TableCell className="whitespace-normal">{tool.input}</TableCell>
          <TableCell className="whitespace-normal">{tool.result}</TableCell>
          <TableCell numeric>{tool.time}</TableCell>
          <TableCell>
            <ToolStatePill state={tool.state} word={tool.stateWord} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// F3's tools table (F3 §4.1): tool, access, what it ran on, result, time and state, scrolling sideways in its frame; phones get cards.
