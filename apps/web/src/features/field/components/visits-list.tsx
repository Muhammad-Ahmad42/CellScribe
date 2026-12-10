"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useFieldPeople } from "../hooks/use-visit-choices";
import type { VisitsPageState } from "../hooks/use-visits-page";
import type { VisitsWords } from "../lib/visits-words";
import type { EmptyKind } from "./visits-empty";
import { VisitsBody } from "./visits-body";
import { VisitsToolbar } from "./visits-toolbar";

type VisitsListProps = {
  page: VisitsPageState;
  words: VisitsWords;
  access: AccessWords;
  workspaceId: string;
};

function emptyKindOf(page: VisitsPageState): EmptyKind {
  if (page.own) return "own";
  if (page.query.filtered) return "filtered";
  return page.query.view.day ? "day" : "never";
}

export function VisitsList({
  page,
  words,
  access,
  workspaceId,
}: VisitsListProps) {
  const { query, visits, list, assign } = page;
  const people = useFieldPeople(workspaceId, page.mayPick);
  const choices = page.mayPick ? (people.resource.data?.data ?? []) : null;
  return (
    <>
      <VisitsToolbar
        {...{ words, filtered: query.filtered }}
        clock={page.clock}
        day={page.day}
        person={query.view.person}
        state={query.view.state}
        counts={list?.counts ?? null}
        people={page.own ? null : choices}
        onDay={query.chooseDay}
        onPerson={query.choosePerson}
        onState={query.chooseState}
        onClear={query.clear}
      />
      <VisitsBody
        {...{ words, access, workspaceId }}
        resource={visits.resource}
        more={visits.more}
        zone={page.clock.zone}
        dayText={page.dayText}
        people={choices ?? []}
        emptyKind={emptyKindOf(page)}
        canPlan={page.mayPlan}
        onAssign={assign.assign}
        onPlan={page.open}
        onClear={query.clear}
        onRetry={visits.retry}
        onMore={visits.showMore}
      />
    </>
  );
}
// The list column under the form (K13 §4): the toolbar, then the day's visits, an empty state, the error or the skeleton.
