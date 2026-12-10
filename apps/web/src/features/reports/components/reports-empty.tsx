import { Button } from "@/components/ui/button";

import type { ReportListWords } from "../lib/report-list-words";
import { CreateReportButton } from "./create-report-button";

type ReportsEmptyProps = {
  words: ReportListWords;
  filtered: boolean;
  onClear: () => void;
  onCreate: () => void;
};

export function ReportsEmpty(props: ReportsEmptyProps) {
  const { words, filtered, onClear, onCreate } = props;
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
        <CreateReportButton
          size="sm"
          label={empty.action}
          reason={words.createReason}
          onCreate={onCreate}
        />
      )}
    </div>
  );
}
// G1's two empty states (G1 §8): no report exists, with "Create a report"; or the filters match nothing, with "Clear the filters".
