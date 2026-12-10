import { IconButton } from "@/components/ui/icon-button";
import { chevronRightGlyph } from "@/components/ui/icons";

import { fillWords } from "../lib/format-figures";
import type { WorklistRow } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { IssueLink } from "./issue-link";

type WorklistCellNameProps = {
  workspaceId: string;
  row: WorklistRow;
  words: WorklistPageWords;
  onEpisode: (episodeId: string) => void;
};

export function WorklistCellName(props: WorklistCellNameProps) {
  const { workspaceId, row, words, onEpisode } = props;
  const { own } = words;
  if (row.kind === "issue") {
    return (
      <IssueLink workspaceId={workspaceId} issueId={row.id}>
        {row.cell.name}
      </IssueLink>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <IconButton
        size="sm"
        icon={chevronRightGlyph}
        label={fillWords(own.showCells, { count: row.cell_count })}
        onClick={() => onEpisode(row.id)}
      />
      <span className="flex flex-col">
        <span className="font-semibold">{own.episode}</span>
        <span className="text-meta text-text-muted">
          {fillWords(own.episodeLine, {
            cells: row.cell_count,
            days: row.days,
          })}
        </span>
      </span>
    </span>
  );
}
// D2's Cell column (D2 §4): an issue's cell name linking to D4, or the folded episode with "Show the {count} cells" opening D3.
