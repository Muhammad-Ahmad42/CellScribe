"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { NotEnoughData } from "@/components/feedback/not-enough-data";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";

import type { EnergyScreen } from "../hooks/use-energy-screen";
import type { EnergyWords } from "../lib/energy-words";
import { EnergyCandidateCards } from "./energy-candidate-cards";
import { EnergyCandidateReview } from "./energy-candidate-review";
import { EnergyCandidateTable } from "./energy-candidate-table";
import { EnergySkeleton } from "./energy-skeleton";

type EnergyBodyProps = {
  workspaceId: string;
  screen: EnergyScreen;
  words: EnergyWords;
  access: AccessWords;
};

export function EnergyBody(props: EnergyBodyProps) {
  const { workspaceId, screen, words, access } = props;
  const { candidates, query, send, zone, chosen } = screen;
  const { resource, list } = candidates;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={candidates.refresh}
      />
    );
  }
  if (!list) return <EnergySkeleton label={words.loading} />;
  if (list.granularity === "daily") {
    const { title, line } = words.daily;
    return <NotEnoughData title={title} description={line} />;
  }
  if (list.rows.length === 0) {
    const { title, line } = words.empty;
    return <EmptyState title={title} description={line} />;
  }
  const shared = {
    ...{ rows: list.rows, zone, words, selected: query.candidate },
    ...{ onChoose: screen.choose, onOpen: send.open },
  };
  return (
    <div className="flex flex-wrap items-start gap-page-region">
      <Card
        padding="none"
        className="min-w-0 grow-2 basis-detail-main overflow-hidden"
      >
        <EnergyCandidateTable
          {...shared}
          sort={query.sort}
          onSort={query.flipSort}
        />
        <EnergyCandidateCards {...shared} {...{ workspaceId, send }} />
      </Card>
      {chosen ? (
        <EnergyCandidateReview
          key={chosen.id}
          {...{ workspaceId, zone, words, send }}
          candidate={chosen}
          className="grow basis-detail-side max-tablet:hidden wide:max-w-detail-side-wide"
        />
      ) : null}
    </div>
  );
}
// D13's body by state (D13 §8): loading, error with Retry, not enough data, empty, or the table, phone cards and review card.
