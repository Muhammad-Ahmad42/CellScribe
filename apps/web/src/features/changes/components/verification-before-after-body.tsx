"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { ChartTable } from "@/components/data-viz/chart-table";

import type { VerificationQuery } from "../hooks/use-verification-query";
import {
  verificationChart,
  verificationChartTable,
} from "../lib/verification-chart";
import { fill, longDayTime } from "../lib/verification-figures";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationChart } from "./verification-chart-chunk";
import { VerificationHeadline } from "./verification-headline";

type VerificationBeforeAfterBodyProps = {
  change: ChangeDetail;
  verification: Verification | null;
  kpiCode: string | null;
  query: VerificationQuery;
  zone: string;
  words: VerificationWords;
  access: PartErrorWords;
};

export function VerificationBeforeAfterBody(
  props: VerificationBeforeAfterBodyProps,
) {
  const { change, verification, kpiCode, query, zone, words, access } = props;
  const row = verification?.kpis.find((each) => each.kpi.code === kpiCode);
  const series = verification?.series.find((each) => each.kpi_code === kpiCode);
  if (!verification || !row || !series) {
    const end = change.after_window_end;
    if (!end || change.verdict_state !== "waiting_for_window") return null;
    return (
      <p className="text-secondary text-text-muted">
        {fill(words.beforeAfter.waiting, longDayTime(end, zone))}
      </p>
    );
  }
  const ctx = {
    kpi: row,
    series,
    cellCount: change.cell_count,
    doneAt: verification.after_range.from,
    zone,
    words,
  };
  return (
    <>
      <VerificationHeadline row={row} words={words} />
      {query.view === "table" ? (
        <ChartTable visible table={verificationChartTable(ctx)} />
      ) : (
        <VerificationChart
          title={words.beforeAfter.chartError}
          access={access}
          chart={verificationChart(ctx)}
        />
      )}
    </>
  );
}
// D10's Before and after body (D10 §8): the headline and the chart or its table, or the wait for the window.
