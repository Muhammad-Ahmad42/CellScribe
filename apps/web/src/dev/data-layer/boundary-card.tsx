"use client";

import { SectionBoundary } from "@/components/feedback/section-boundary";
import { Card } from "@/components/ui/card";

import { BreakablePart } from "./breakable-part";
import type { DataPageWords } from "./data-words";

export function BoundaryCard({ words }: { words: DataPageWords }) {
  const { section, retry, reference } = words.states;
  return (
    <Card padding="screen" className="flex flex-col gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {words.data.boundary.heading}
      </h2>
      <SectionBoundary
        title={section.title}
        description={section.description}
        retryLabel={retry}
        referenceTemplate={reference}
      >
        <BreakablePart words={words.data.boundary} />
      </SectionBoundary>
    </Card>
  );
}
// The data page's SectionBoundary example: a part that breaks on request turns into its error state, and Retry renders it again.
