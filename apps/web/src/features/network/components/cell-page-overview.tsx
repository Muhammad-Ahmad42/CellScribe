import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageAbout } from "./cell-page-about";
import { CellPageDayIssues } from "./cell-page-day-issues";

type CellPageOverviewProps = {
  workspaceId: string;
  cell: CellDetail;
  words: CellPageWords;
  onOpenAll: () => void;
};

export function CellPageOverview(props: CellPageOverviewProps) {
  const { workspaceId, cell, words, onOpenAll } = props;
  const issues = cell.open_issues;
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
        <CellPageAbout cell={cell} words={words} />
      </div>
      {issues === null ? null : (
        <div className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide">
          <CellPageDayIssues
            workspaceId={workspaceId}
            cell={cell}
            issues={issues}
            words={words}
            onOpenAll={onOpenAll}
          />
        </div>
      )}
    </div>
  );
}
// D5's Overview tab (D5 §4): About this cell in the main column, the day's issues beside it when the role may read issues.
