import { fillWords } from "../lib/format-figures";
import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { IssueLink } from "./issue-link";

type CellProps = { row: IssueRow; words: RunIssuesWords; workspaceId?: string };

export function CellName({ row, words, workspaceId = "" }: CellProps) {
  return (
    <span className="flex flex-col">
      <IssueLink workspaceId={workspaceId} issueId={row.id}>
        {row.cell_name}
      </IssueLink>
      <span className="text-meta text-text-muted">
        {row.episode_name
          ? fillWords(words.own.episode, { name: row.episode_name })
          : words.own.onItsOwn}
      </span>
    </span>
  );
}
// E6's cell column (E6 §4): the cell name, a link to D4, over its episode or "On its own".
