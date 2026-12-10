"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { FigureSourceRow } from "@/components/ui/figure-source-row";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { SourceLink } from "@/components/ui/source-link";
import { fillTemplate, formatNumber, isWordUnit } from "@/lib/format";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type FigureSourcesCardProps = {
  figures: Reply["figures"];
  words: ReplyWords["figures"];
  onSource: (factId: string, trigger: HTMLElement) => void;
};

const DASH = "—";

function shown(value: number | null, unit: string) {
  if (value === null) return DASH;
  return isWordUnit(unit)
    ? formatNumber(value)
    : `${formatNumber(value)}${unit}`;
}

export function FigureSourcesCard({
  figures,
  words,
  onSource,
}: FigureSourcesCardProps) {
  const headingId = useId();
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.title}
        </h2>
        <div className="flex flex-col">
          {figures.map((figure) => (
            <FigureSourceRow
              key={figure.fact_id}
              weight="figure"
              label={figure.label}
              figure={shown(figure.value, figure.unit)}
              sources={
                <>
                  {figure.sources.map((source) => (
                    <SourceLink
                      key={source.fact_id}
                      size="sm"
                      className="font-sans"
                      aria-label={fillTemplate(words.sourceName, {
                        label: source.label,
                      })}
                      onClick={(event) =>
                        onSource(source.fact_id, event.currentTarget)
                      }
                    >
                      {source.label}
                    </SourceLink>
                  ))}
                  {figure.no_cause ? (
                    <Pill tone="outline" icon={statusUnknownGlyph}>
                      {words.noCause}
                    </Pill>
                  ) : null}
                </>
              }
            />
          ))}
        </div>
      </section>
    </Card>
  );
}
// "Figures and their sources" (F5 §4.1): each figure with its value and source links, and "No cause in the files" where none is.
