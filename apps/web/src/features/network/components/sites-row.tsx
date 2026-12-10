import { ActionButton } from "@/components/ui/action-button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { SitesRowView } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesCellName } from "./sites-cell-name";
import { SitesGroupLines } from "./sites-group-lines";
import { SitesValue } from "./sites-value";

type SitesRowProps = {
  workspaceId: string;
  row: SitesRowView;
  words: SitesWords;
  correctReason: string | undefined;
  onCorrect: (cellId: number) => void;
};

export function SitesRow(props: SitesRowProps) {
  const { workspaceId, row, words, correctReason } = props;
  return (
    <TableRow data-cell={row.id}>
      <TableCell className="ps-card-inline">
        <span className="flex min-w-0 flex-col">
          <SitesCellName workspaceId={workspaceId} row={row} />
          <span className="text-meta text-text-muted tabular-nums">
            {row.rat}
            {words.values.separator}
            <SitesValue value={row.band} />
          </span>
          <span className="desktop:hidden">
            <SitesGroupLines row={row} />
          </span>
        </span>
      </TableCell>
      <TableCell>
        <span className="flex flex-col items-start gap-1">
          {row.noSite ? (
            <Pill tone="warning" icon={triangleAlertGlyph}>
              {words.values.noSite}
            </Pill>
          ) : (
            <SitesValue value={row.siteCode} className="tabular-nums" />
          )}
          {row.coordinates ? (
            <SitesValue
              value={row.coordinates}
              className="text-meta text-text-muted tabular-nums"
            />
          ) : null}
          <span className="text-meta text-text-muted tabular-nums laptop:hidden">
            <SitesValue value={row.azimuth} />
            {words.values.separator}
            {row.neighbours}
          </span>
        </span>
      </TableCell>
      <TableCell className="max-desktop:hidden">
        <SitesGroupLines row={row} />
      </TableCell>
      <TableCell numeric className="max-laptop:hidden">
        <SitesValue value={row.azimuth} />
      </TableCell>
      <TableCell numeric className="max-laptop:hidden">
        {row.neighbours}
      </TableCell>
      <TableCell className="pe-card-inline text-end">
        <ActionButton
          size="sm"
          kind="tertiary"
          data-correct={row.id}
          aria-label={fillTemplate(words.table.correctName, { name: row.name })}
          allowed={correctReason === undefined}
          reason={correctReason}
          onClick={() => props.onCorrect(row.id)}
        >
          {words.table.correct}
        </ActionButton>
      </TableCell>
    </TableRow>
  );
}
// One cell's row (J9 §4.6, §10): name, technology and band, site or "No site", groups, azimuth, neighbours and "Correct".
