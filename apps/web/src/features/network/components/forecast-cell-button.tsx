import { TextButton } from "@/components/ui/text-button";
import { fillTemplate } from "@/lib/format";

import { cellSub } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";

type ForecastCellButtonProps = {
  row: Forecast;
  chosen: boolean;
  words: ForecastWords;
  onPick: (row: Forecast) => void;
};

export function ForecastCellButton(props: ForecastCellButtonProps) {
  const { row, chosen, words, onPick } = props;
  return (
    <span className="flex min-w-0 flex-col items-start">
      <TextButton
        aria-pressed={chosen}
        aria-label={fillTemplate(words.pick, { cell: row.cell.name })}
        data-forecast-cell={row.cell.id}
        className="font-medium pointer-coarse:min-h-control-touch"
        onClick={() => onPick(row)}
      >
        {row.cell.name}
      </TextButton>
      <span className="text-meta text-text-muted">{cellSub(row, words)}</span>
    </span>
  );
}
// A row's cell name as a button (D8 §7, §12): "Show the trend for {cell}", pressed when chosen, over "site 0291 · n78".
