"use client";

import type { ComponentProps } from "react";

import { useIdleReady } from "@/components/media/use-idle-ready";
import { FilterBar } from "@/components/ui/filter-bar";
import type { IssueFilters } from "@/features/worklist";
import { createChunk, useChunk } from "@/lib/chunks";

type DeferredFiltersProps = ComponentProps<typeof IssueFilters>;

const filters = createChunk<DeferredFiltersProps>(
  async () => (await import("@/features/worklist")).IssueFilters,
);

export function DeferredFilters(props: DeferredFiltersProps) {
  const settled = useIdleReady();
  const { view: Filters } = useChunk(filters, settled);
  if (!Filters) return <FilterBar>{props.leading}</FilterBar>;
  return <Filters {...props} />;
}
// O15's chips in their own chunk, fetched once the page has settled (P147): the Group and View controls show at once, the chips follow.
