import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { CauseMeter } from "./cause-meter";

type CauseButtonProps = {
  row: IssueRow;
  words: RunIssuesWords;
  onOpen?: () => void;
};

export function CauseButton({ row, words, onOpen }: CauseButtonProps) {
  const cause = row.likely_cause;
  if (!cause || !onOpen) return <CauseMeter row={row} words={words} />;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className="-mx-1 cursor-pointer rounded-sm border-0 bg-transparent px-1 text-start text-inherit hover:bg-primary-soft focus-visible:focus-ring"
      onClick={onOpen}
    >
      <CauseMeter row={row} words={words} />
      <span className="sr-only">{words.own.causeFeedback}</span>
    </button>
  );
}
// E6's likely cause as a button (E6-Q2): it opens O8's check form; its name comes from its content, so it holds the visible text.
