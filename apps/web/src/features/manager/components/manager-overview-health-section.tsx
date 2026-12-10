"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { AppError } from "@/lib/errors";

import { hintOf } from "../lib/manager-overview-figures";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { OverviewView } from "../hooks/use-overview-view";
import type { ManagerOverview } from "../schemas/manager-overview-schema";
import { ManagerOverviewHealthCards } from "./manager-overview-health-cards";
import { ManagerOverviewHealthTable } from "./manager-overview-health-table";
import { ManagerOverviewCardsSkeleton } from "./manager-overview-skeleton";

type HealthSectionProps = {
  overview: ManagerOverview | null;
  error: AppError | null;
  view: OverviewView;
  onView: (view: OverviewView) => void;
  words: ManagerOverviewWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ManagerOverviewHealthSection(props: HealthSectionProps) {
  const { overview, error, view, onView, words, access, onRetry } = props;
  const headingId = useId();
  const body = () => {
    if (error && !overview) {
      return (
        <PartError
          title={words.health.error}
          error={error}
          access={access}
          onRetry={onRetry}
        />
      );
    }
    if (!overview) return <ManagerOverviewCardsSkeleton />;
    if (view === "table") {
      return <ManagerOverviewHealthTable {...{ overview, words }} />;
    }
    return (
      <ManagerOverviewHealthCards {...{ overview, words, access, onRetry }} />
    );
  };
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id={headingId} className="text-section-heading ground-text">
          {words.health.heading}
        </h2>
        {overview ? (
          <span className="text-meta text-text-muted">
            {hintOf(overview, words)}
          </span>
        ) : null}
        {overview ? (
          <SegmentedControl
            aria-label={words.health.viewName}
            className="ms-auto"
            value={view}
            onChange={(next) => onView(next === "table" ? "table" : "cards")}
            options={[
              { value: "cards", label: words.health.cards },
              { value: "table", label: words.health.table },
            ]}
          />
        ) : null}
      </div>
      {body()}
    </section>
  );
}
// H1's Workspace health section (H1 §4): its heading, hint and view switch, then the cards or the table, a skeleton or its own error.
