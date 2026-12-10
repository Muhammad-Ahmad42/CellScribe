import type { ReactNode } from "react";

import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastRowCard } from "./forecast-row-card";

type ForecastCardsProps = {
  rows: readonly Forecast[];
  chosen: number | null;
  hourly: boolean;
  words: ForecastWords;
  detail: ReactNode;
  onPick: (row: Forecast) => void;
};

export function ForecastCards(props: ForecastCardsProps) {
  const { rows, chosen, hourly, words, detail, onPick } = props;
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li
          key={row.cell.id}
          data-forecast-row={row.cell.id}
          className="flex flex-col gap-2"
        >
          <ForecastRowCard
            chosen={row.cell.id === chosen}
            {...{ row, hourly, words, onPick }}
          />
          {row.cell.id === chosen ? detail : null}
        </li>
      ))}
    </ul>
  );
}
// D8's rows as cards on a phone (D8 §10), the trend card opening under the chosen one; the table hides at the same width.
