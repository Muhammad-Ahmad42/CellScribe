import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { SitesRowView } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesCellName } from "./sites-cell-name";
import { SitesGroupLines } from "./sites-group-lines";
import { SitesValue } from "./sites-value";

type SitesCardProps = {
  workspaceId: string;
  row: SitesRowView;
  words: SitesWords;
  correctReason: string | undefined;
  onCorrect: (cellId: number) => void;
};

export function SitesCard(props: SitesCardProps) {
  const { workspaceId, row, words, correctReason } = props;
  return (
    <Card nested className="flex flex-col gap-2 px-card-compact-inline py-3">
      <span className="flex items-center justify-between gap-2">
        <SitesCellName workspaceId={workspaceId} row={row} />
        <Pill tone="neutral">{row.rat}</Pill>
      </span>
      <span className="flex flex-wrap items-center gap-x-2 text-secondary tabular-nums">
        {row.noSite ? (
          <Pill tone="warning" icon={triangleAlertGlyph}>
            {words.values.noSite}
          </Pill>
        ) : (
          <SitesValue value={row.siteCode} />
        )}
        {row.coordinates ? (
          <SitesValue value={row.coordinates} className="text-text-muted" />
        ) : null}
      </span>
      <SitesGroupLines row={row} />
      <span className="text-meta text-text-muted tabular-nums">
        {words.table.azimuth} <SitesValue value={row.azimuth} />
        {words.values.separator}
        {row.neighbours}
      </span>
      <ActionButton
        size="sm"
        touch
        data-correct={row.id}
        aria-label={fillTemplate(words.table.correctName, { name: row.name })}
        allowed={correctReason === undefined}
        reason={correctReason}
        onClick={() => props.onCorrect(row.id)}
      >
        {words.table.correct}
      </ActionButton>
    </Card>
  );
}
// One cell as a phone card (J9 §10): name and technology, site and coordinates, region and cluster, azimuth and neighbours, then "Correct".
