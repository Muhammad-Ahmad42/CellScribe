"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { chevronRightGlyph } from "@/components/ui/icons";
import { fillTemplate, formatEither } from "@/lib/format";
import { mergeClasses } from "@/lib/styling/variants";

import { groupsLine } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast, ForecastWithheld } from "../schemas/forecast-schema";
import { ForecastTrendFacts } from "./forecast-trend-facts";
import { ForecastTrendHeadline } from "./forecast-trend-headline";
import { ForecastTrendView } from "./forecast-trend-view";

export type ForecastTrendCardProps = {
  row: Forecast;
  hourly: boolean;
  view: "chart" | "table";
  withheld: readonly ForecastWithheld[];
  words: ForecastWords;
  access: PartErrorWords;
  onView: (view: string) => void;
  onOpen: (row: Forecast) => void;
  className?: string;
};

function openReason(
  withheld: readonly ForecastWithheld[],
  words: ForecastWords,
) {
  const found = withheld.find((each) => each.action === "open_cell");
  if (!found) return null;
  if (found.code === "missing_capability" && found.required_roles.length) {
    const roles = formatEither(found.required_roles);
    return fillTemplate(words.needsRoles, { roles });
  }
  return found.reason;
}

export function ForecastTrendCard(props: ForecastTrendCardProps) {
  const { row, hourly, view, withheld, words, access } = props;
  const reason = openReason(withheld, words);
  const head = fillTemplate(words.card.head, {
    site: row.cell.site,
    band: row.cell.band ?? words.dash,
    groups: groupsLine(row),
  });
  return (
    <Card
      asChild
      padding="screen"
      className={mergeClasses("flex flex-col gap-card-loose", props.className)}
    >
      <aside aria-label={row.cell.name} data-forecast-card={row.cell.id}>
        <div className="flex flex-col">
          <CardHead title={row.cell.name} />
          <span className="text-meta text-text-muted">{head}</span>
        </div>
        <ForecastTrendHeadline row={row} words={words} />
        <ForecastTrendView
          {...{ row, view, words, access }}
          onView={props.onView}
        />
        <ForecastTrendFacts row={row} hourly={hourly} words={words} />
        <ActionButton
          kind="tertiary"
          className="-ms-3 self-start"
          allowed={reason === null}
          reason={reason ?? undefined}
          trailingIcon={chevronRightGlyph}
          onClick={() => props.onOpen(row)}
        >
          {words.card.open}
        </ActionButton>
      </aside>
    </Card>
  );
}
// D8's trend card (D8 §4): the cell, the headline, the chart or its table, four facts and "Open cell page", withheld with its reason.
