import type { ReactNode } from "react";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName } from "@/lib/format";

import type { FileView } from "../lib/load-health-file-view";
import { LoadHealthFileState } from "./load-health-file-state";

type LoadHealthFileRowProps = {
  file: FileView;
  dash: string;
  action: ReactNode;
};

export function LoadHealthFileRow({
  file,
  dash,
  action,
}: LoadHealthFileRowProps) {
  return (
    <TableRow>
      <TableCell className="ps-card-inline">
        <span className="flex flex-col">
          <span className="font-medium">{displayName(file.name)}</span>
          <span className="text-meta text-text-muted">{file.via}</span>
        </span>
      </TableCell>
      <TableCell className="tabular-nums">{file.received ?? dash}</TableCell>
      <TableCell numeric>
        <span className="flex flex-col">
          <span>{file.rows}</span>
          <span className="text-meta text-text-muted">{file.rejected}</span>
        </span>
      </TableCell>
      <TableCell numeric>{file.slashZero ?? dash}</TableCell>
      <TableCell numeric>{file.nil ?? dash}</TableCell>
      <TableCell numeric>{file.health ?? dash}</TableCell>
      <TableCell className="h-auto py-2 whitespace-normal">
        <LoadHealthFileState file={file} />
      </TableCell>
      <TableCell className="pe-3 text-end">{action}</TableCell>
    </TableRow>
  );
}
// One file's row in E4's Files table (E4 §4): name over its source, time, rows over rejected, "/0", NIL, score, state and its action.
