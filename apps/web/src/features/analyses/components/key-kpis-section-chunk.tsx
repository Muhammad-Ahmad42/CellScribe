"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";
import { useAccess } from "@/lib/session";

import type { KeyKpisSectionProps } from "./key-kpis-section";
import { KpiGridSkeleton } from "./kpi-grid-skeleton";

const section = createChunk<KeyKpisSectionProps>(async () => {
  const { KeyKpisSection: loaded } = await import("./key-kpis-section");
  return loaded;
});

export function KeyKpisSection(props: KeyKpisSectionProps) {
  const { words, access } = props;
  const allowed = useAccess({ capability: "kpis.read", flag: "web_workspace" });
  const { view, error, retry } = useChunk(section, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        title={words.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-1/4" />
        <KpiGridSkeleton />
      </div>
    );
  }
  return createElement(view, props);
}
// D1's key KPIs in their own chunk with the charts (P147), for who may see them: their skeleton meanwhile, an error with Retry.
