import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { dayText, fillWords } from "../lib/format-figures";
import type { IssuePage, Severity } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { EmptyPart } from "./empty-part";

type RunIssuesEmptyProps = {
  page: IssuePage;
  severity: Severity | null;
  words: RunIssuesWords;
  reportAction?: ReactNode;
  onClear: () => void;
};

export function RunIssuesEmpty(props: RunIssuesEmptyProps) {
  const { page, severity, words, reportAction, onClear } = props;
  const { own, shared } = words;
  const day = page.day === null ? "" : dayText(page.day);
  if (page.counts.all === 0 && !page.group) {
    return (
      <EmptyPart
        title={fillWords(own.emptyTitle, { day })}
        line={fillWords(own.emptyLine, { cells: page.cell_count })}
      >
        {reportAction}
      </EmptyPart>
    );
  }
  const title =
    page.group && page.counts.all === 0
      ? fillWords(own.emptyGroup, { group: page.group.name, day })
      : fillWords(own.emptySeverity, {
          severity: severity
            ? shared.severity[severity].toLocaleLowerCase()
            : "",
          day,
        });
  return (
    <EmptyPart title={title} line={own.emptyFilterLine}>
      <Button size="sm" onClick={onClear}>
        {own.showAllIssues}
      </Button>
    </EmptyPart>
  );
}
// E6's empty issues (E6 §8): a run that found none, with the report's own action when the route gives it, or a filter with no match.
