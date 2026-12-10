import { Button } from "@/components/ui/button";

import type { RunsWords } from "../lib/runs-words";
import type { RunList } from "../store/runs-store";
import { StartAnalysis } from "./start-analysis";

type RunsEmptyProps = {
  workspaceId: string;
  words: RunsWords;
  filtered: boolean;
  list: RunList | null;
  onClear: () => void;
};

export function RunsEmpty(props: RunsEmptyProps) {
  const { workspaceId, words, filtered, list, onClear } = props;
  const { empty } = words;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">
        {filtered ? empty.filteredTitle : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {filtered ? empty.filteredLine : empty.line}
      </span>
      {filtered ? (
        <Button size="sm" onClick={onClear}>
          {words.clear}
        </Button>
      ) : (
        <StartAnalysis
          size="sm"
          workspaceId={workspaceId}
          label={empty.action}
          list={list}
        />
      )}
    </div>
  );
}
// E1's two empty states (E1 §8): no run exists, with "Start analysis"; or the filters match nothing, with "Clear the filters".
