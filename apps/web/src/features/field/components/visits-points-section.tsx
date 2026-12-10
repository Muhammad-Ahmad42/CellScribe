"use client";

import { useRouter } from "next/navigation";

import { NotEnoughData } from "@/components/feedback/not-enough-data";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";
import type { Resource } from "@/lib/store";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { TestPointList } from "../schemas/visits-schema";
import { VisitsTestPointsTable } from "./visits-test-points-table";

type VisitsPointsSectionProps = {
  resource: Resource<TestPointList>;
  hasCells: boolean;
  workspaceId: string;
  words: VisitsFormWords;
  onRetry: () => void;
};

export function VisitsPointsSection(props: VisitsPointsSectionProps) {
  const { resource, hasCells, workspaceId, words, onRetry } = props;
  const router = useRouter();
  const canOpenSites = useAccess({
    capability: "cells.read",
    flag: "sites_and_cells",
  });
  const { points } = words;
  if (!hasCells) {
    return <p className="text-meta text-text-muted">{points.noCells}</p>;
  }
  if (resource.status === "error") {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2">
        <span className="text-meta text-critical">{points.failed}</span>
        <Button kind="tertiary" size="sm" onClick={onRetry}>
          {points.retry}
        </Button>
      </div>
    );
  }
  const list = resource.data;
  if (!list) {
    return (
      <div aria-busy="true" aria-label={points.loading}>
        <Skeleton className="h-table-row-compact w-full" />
      </div>
    );
  }
  if (list.not_enough) {
    const description = fillTemplate(words.notEnough.description, {
      count: list.not_enough.cells_without_place,
    });
    const toSites = () =>
      router.push(hrefFor("settings.sites", { workspaceId }));
    return (
      <NotEnoughData
        title={words.notEnough.title}
        description={description}
        actionLabel={canOpenSites ? words.notEnough.action : undefined}
        onAction={canOpenSites ? toSites : undefined}
      />
    );
  }
  return <VisitsTestPointsTable points={list.data} words={words} />;
}
// The proposed points for chosen cells (K13 §8): loading, the table, "Not enough data" with a way to J9, or "Couldn't load" with Retry.
