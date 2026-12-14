import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import { dayText, fillWords } from "../lib/format-figures";
import type { IssuePage } from "../lib/worklist-types";
import type { TopIssuesWords } from "../lib/worklist-words";
import { EmptyPart } from "./empty-part";

type TopIssuesEmptyProps = {
  workspaceId: string;
  page: IssuePage;
  words: TopIssuesWords;
};

export function TopIssuesEmpty(props: TopIssuesEmptyProps) {
  const { workspaceId, page, words } = props;
  const { own } = words;
  if (page.day === null || page.run_id === null) {
    return <EmptyPart title={own.noRunTitle} line={own.noRunLine} />;
  }
  const run = { workspaceId, runId: page.run_id };
  return (
    <EmptyPart
      title={fillWords(own.emptyTitle, { day: dayText(page.day) })}
      line={fillWords(own.emptyLine, { cells: page.cell_count })}
    >
      <Button asChild size="sm">
        <Link href={hrefFor("analyses.results", run)}>{own.openReport}</Link>
      </Button>
    </EmptyPart>
  );
}
// D1's Top issues with none (D1 §8): the day, the cells that stayed normal and the report link; before any run, "No analysis yet".
