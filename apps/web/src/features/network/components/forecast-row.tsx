import { Sparkline } from "@/components/data-viz/sparkline";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import { sparkSentence } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastCellButton } from "./forecast-cell-button";
import { ForecastNextHour } from "./forecast-next-hour";
import { ForecastNowLimit } from "./forecast-now-limit";
import { ForecastWeeks } from "./forecast-weeks";

type ForecastRowProps = {
  row: Forecast;
  chosen: boolean;
  hourly: boolean;
  words: ForecastWords;
  onPick: (row: Forecast) => void;
};

export function ForecastRow(props: ForecastRowProps) {
  const { row, chosen, hourly, words, onPick } = props;
  return (
    <TableRow
      selected={chosen}
      data-forecast-row={row.cell.id}
      className="transition-colors duration-(--dur-fast)"
    >
      <TableCell className="ps-card-inline">
        <ForecastCellButton {...{ row, chosen, words, onPick }} />
      </TableCell>
      <TableCell numeric>
        <ForecastWeeks row={row} words={words} />
      </TableCell>
      <TableCell className="max-wide:hidden">
        <Sparkline
          values={row.trend.points.map((point) => point.value)}
          label={sparkSentence(row, words)}
        />
      </TableCell>
      <TableCell numeric>
        <ForecastNowLimit row={row} words={words} />
      </TableCell>
      <TableCell className="pe-card-inline">
        <ForecastNextHour risk={hourly ? row.next_hour : null} words={words} />
      </TableCell>
    </TableRow>
  );
}
// One cell's row in D8's table (D8 §4): name button, weeks to congestion, the trend from 1600 up, now vs limit, and the next hour.
