import { Sparkline } from "@/components/data-viz/sparkline";

import type { WorklistRow } from "../lib/worklist-page-types";

export function WorklistTrend({ row }: { row: WorklistRow }) {
  const { values, band } = row.trend;
  return <Sparkline values={values} band={band ?? undefined} />;
}
// D2's 14 days (D2 §4, §12): the row's sparkline on its normal band, drawn at once and hidden from screen readers.
