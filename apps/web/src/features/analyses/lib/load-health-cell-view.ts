import { fillTemplate } from "@/lib/format";

import type { LoadCell } from "../schemas/load-health-schema";
import type { LoadHealthWords } from "./load-health-words";

export type CellView = {
  id: number;
  name: string;
  days: string;
  missing: number;
  outage: number;
  slashZero: number;
  nil: number;
  line: string;
  include: string;
};

export function cellViewOf(cell: LoadCell, words: LoadHealthWords["cells"]) {
  const days = { reported: cell.days_reported, expected: cell.days_expected };
  const view: CellView = {
    id: cell.cell_id,
    name: cell.name,
    days: fillTemplate(words.daysOf, days),
    missing: cell.missing_days,
    outage: cell.outage_days,
    slashZero: cell.slash_zero,
    nil: cell.nil,
    line: fillTemplate(words.card, {
      ...days,
      missing: cell.missing_days,
      outage: cell.outage_days,
      slashZero: cell.slash_zero,
      nil: cell.nil,
    }),
    include: fillTemplate(words.include, { cell: cell.name }),
  };
  return view;
}
// One cell as E4 words it (E4 §4, §10): days reported, missing, outage, "/0" and NIL, its card line and its checkbox's name.
