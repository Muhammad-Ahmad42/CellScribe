import { RankBadge } from "@/components/ui/rank-badge";

import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";

type RankCellProps = { row: IssueRow; words: RunIssuesWords };

export function RankCell({ row, words }: RankCellProps) {
  return (
    <RankBadge
      rank={row.rank}
      aria-label={`${words.own.rankName} ${row.rank}`}
    />
  );
}
// E6's rank cell (E6 §12): the badge, read as "Rank 1".
