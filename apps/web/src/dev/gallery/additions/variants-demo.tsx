"use client";

import { useState } from "react";

import { TrendChart } from "@/components/data-viz/trend-chart";
import { Card } from "@/components/ui/card";
import { Dropzone } from "@/components/ui/dropzone";

import { doc } from "../doc-styles";
import { TREND_DATA, TREND_ROWS } from "./chart-data";

type VariantsDemoWords = Record<
  | "dropTitle"
  | "choose"
  | "dropHint"
  | "trendTitle"
  | "trendLabel"
  | "line"
  | "band"
  | "caption"
  | "day"
  | "value"
  | "period"
  | "days"
  | "hours",
  string
>;

export function VariantsDemo({ words }: { words: VariantsDemoWords }) {
  const [period, setPeriod] = useState("days");
  return (
    <>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{words.dropTitle}</h3>
        <Dropzone buttonLabel={words.choose} onFiles={() => undefined} active>
          <span className="text-secondary">{words.dropHint}</span>
        </Dropzone>
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{words.trendTitle}</h3>
        <TrendChart
          label={words.trendLabel}
          data={TREND_DATA}
          legend={{ line: words.line, band: words.band }}
          table={{
            caption: words.caption,
            columns: [words.day, words.value],
            rows: TREND_ROWS,
          }}
          period={{
            label: words.period,
            value: period,
            onChange: setPeriod,
            options: [
              { value: "days", label: words.days },
              { value: "hour", label: words.hours },
            ],
          }}
        />
      </Card>
    </>
  );
}
// The additions page's stateful variants: a Dropzone pinned to its drag-over state and a TrendChart whose period switch works.
