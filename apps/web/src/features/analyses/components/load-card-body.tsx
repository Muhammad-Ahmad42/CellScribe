import Link from "next/link";

import { HealthRing } from "@/components/data-viz/health-ring";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { AnalysesWords } from "../lib/analyses-words";
import { factsOf, type LoadLink } from "../lib/load-view";
import type { LoadSummary } from "../schemas/load-schema";
import { LoadOutcome } from "./load-outcome";

type LoadCardBodyProps = {
  workspaceId: string;
  load: LoadSummary;
  link: LoadLink | null;
  canOpenRun: boolean;
  words: AnalysesWords["load"];
};

function runHref(workspaceId: string, link: LoadLink) {
  const id = link.kind === "results" ? "analyses.results" : "analyses.progress";
  return hrefFor(id, { workspaceId, runId: link.runId });
}

export function LoadCardBody({
  workspaceId,
  load,
  link,
  canOpenRun,
  words,
}: LoadCardBodyProps) {
  const score = load.health_score;
  const scored = (template: string) =>
    score === null ? words.noHealth : fillTemplate(template, { score });
  const day = formatShortDay(load.day);
  const healthHref = hrefFor("analyses.dataHealth", {
    workspaceId,
    loadId: load.id,
  });
  return (
    <>
      <div className="flex items-center gap-4">
        <HealthRing
          score={score}
          missing={words.dash}
          label={scored(words.ring)}
          reveal
        />
        <div className="flex flex-col gap-1 text-body">
          <span className="text-control-lg font-semibold">
            {scored(words.health)}
          </span>
          <span className="text-text-muted tabular-nums">
            {factsOf(load, words)}
          </span>
          <LoadOutcome load={load} words={words} />
        </div>
      </div>
      <div className="-ms-3 mt-auto -mb-card-links-pull flex gap-1">
        {link && canOpenRun ? (
          <Button asChild kind="tertiary" size="sm">
            <Link href={runHref(workspaceId, link)} aria-label={link.name}>
              {link.label}
              <Icon glyph={chevronRightGlyph} />
            </Link>
          </Button>
        ) : null}
        <Button asChild kind="tertiary" size="sm">
          <Link
            href={healthHref}
            aria-label={fillTemplate(words.dataHealthName, { day })}
          >
            {words.dataHealth}
          </Link>
        </Button>
      </div>
    </>
  );
}
// The body of D1's load card: the data-health ring beside its three lines, then "Open results" or "Open progress" and "Data health".
