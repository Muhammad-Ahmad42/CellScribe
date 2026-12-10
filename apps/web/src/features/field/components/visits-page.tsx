"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { plusGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { useVisitsPage } from "../hooks/use-visits-page";
import type { VisitsFormWords } from "../lib/visits-form-words";
import type { VisitsWords } from "../lib/visits-words";
import { PlanVisitForm } from "./plan-visit-form";
import { VisitsAside } from "./visits-aside";
import { VisitsBanners } from "./visits-banners";
import { VisitsList } from "./visits-list";

export type VisitsPageProps = {
  workspaceId: string;
  words: VisitsWords;
  formWords: VisitsFormWords;
  access: AccessWords;
};

export function VisitsPage(props: VisitsPageProps) {
  const { workspaceId, words, formWords, access } = props;
  const page = useVisitsPage(workspaceId, words);
  const { query, clock, visits, list, choices } = page;
  const { error } = visits.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, error, access };
    return <FailedInPlace {...failure} />;
  }
  const reason = list?.withheld_actions[0]?.reason ?? words.planReason;
  const line = fillTemplate(page.own ? words.lineOwn : words.line, {
    zone: clock.zone,
  });
  return (
    <>
      <PageHeader
        title={words.title}
        description={line}
        actions={
          <ActionButton
            kind="primary"
            icon={plusGlyph}
            allowed={page.mayPlan}
            reason={reason}
            data-visits-plan
            onClick={page.open}
          >
            {words.plan}
          </ActionButton>
        }
        className="max-tablet:[&>div:last-child]:w-full"
      />
      <VisitsBanners
        {...{ words, formWords }}
        changed={page.assign.changed}
        changeClosed={choices.closed}
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {page.formOpen ? (
            <PlanVisitForm
              workspaceId={workspaceId}
              words={formWords}
              formWords={formWords}
              today={page.today}
              zone={clock.zone}
              changeId={query.view.change}
              onChange={query.chooseChange}
              onPlanned={page.planned}
              onClose={page.close}
              onSay={page.say}
              onCells={choices.setCells}
            />
          ) : null}
          <VisitsList {...{ page, words, access, workspaceId }} />
        </div>
        <VisitsAside
          {...{ workspaceId, words, formWords }}
          change={choices.change}
          points={choices.points.resource}
          hasCells={choices.cells.length > 0}
          onRetry={choices.points.retry}
        />
      </div>
      <p role="status" className="sr-only">
        {page.heard}
      </p>
    </>
  );
}
// K13 Field visits (K13 §4): the header with "Plan a visit", the form and the day's visits by engineer, and the side cards.
