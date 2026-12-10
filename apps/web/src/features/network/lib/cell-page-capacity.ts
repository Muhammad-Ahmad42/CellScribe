import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { formatShortDay } from "@/lib/format";

import { dayText, figureText, fill } from "./cell-page-figures";
import { chartTicks } from "./cell-page-ticks";
import type { CellForecast } from "./cell-page-types";
import type { CellPageWords } from "./cell-page-words";

type CapacityWords = CellPageWords["capacity"];

export function weeksText(weeks: number, words: CapacityWords): string {
  if (weeks <= 0) return words.atLimit;
  if (weeks < 1) return words.underOne;
  const count = Math.floor(weeks);
  return count === 1 ? words.weeksOne : fill(words.weeksOther, { count });
}

const shownOf = (value: number | null, unit: string, dash: string) =>
  value === null ? dash : figureText(value, unit);

export function perWeekText(row: CellForecast, words: CellPageWords) {
  const change = row.change_per_week;
  if (change === null) return words.dash;
  const shown = figureText(Math.abs(change), row.kpi.unit);
  const signed = change < 0 ? `−${shown}` : shown;
  return fill(words.capacity.perWeek, { value: signed });
}

function capacityTable(
  row: CellForecast,
  words: CellPageWords,
): ChartTableData {
  const own = words.capacity;
  const { unit, name } = row.kpi;
  const past = row.trend.points.map((point) => ({ point, projected: false }));
  const ahead = row.projection.map((point) => ({ point, projected: true }));
  return {
    caption: fill(own.caption, { kpi: name, cell: row.cell.name }),
    columns: [own.weekOf, name, own.projected],
    rows: [...past, ...ahead].map(({ point, projected }) => {
      const shown = shownOf(point.value, unit, words.dash);
      return {
        label: dayText(point.period_start),
        cells: projected ? [words.dash, shown] : [shown, words.dash],
      };
    }),
  };
}

function capacityData(row: CellForecast) {
  const past = row.trend.points;
  const ahead = row.projection;
  const join = past.length - 1;
  const all = [...past, ...ahead];
  const numbers = all.flatMap((point) =>
    point.value === null ? [] : [point.value],
  );
  if (row.limit !== null) numbers.push(row.limit);
  const { values, domain } = chartTicks(numbers);
  const projection = all.map((point, index) =>
    index < join ? null : point.value,
  );
  return {
    points: all.map((point, index) => ({
      label: formatShortDay(point.period_start),
      value: index <= join ? point.value : null,
    })),
    ticks: values.map((value) => ({
      value,
      label: figureText(value, row.kpi.unit),
    })),
    domain,
    comparison: ahead.length ? projection : undefined,
  };
}

export function capacityChart(
  row: CellForecast,
  words: CellPageWords,
): TrendChartProps {
  const own = words.capacity;
  const { unit, name } = row.kpi;
  const values = {
    kpi: name,
    cell: row.cell.name,
    now: shownOf(row.now, unit, words.dash),
    limit: shownOf(row.limit, unit, words.dash),
  };
  return {
    label: fill(own.sentence, values),
    data: capacityData(row),
    legend: {
      line: name,
      comparison: row.projection.length ? own.projection : undefined,
    },
    table: capacityTable(row, words),
  };
}
// D5's Capacity figures from D8's row (D8 §8): weeks to congestion in words, the change a week, and the trend with its projection.
