import type { CellNeighbours } from "../lib/cell-page-types";
import {
  AS_OF,
  CELL_NR04122,
  NEIGHBOUR_CELLS,
} from "./cell-page-cells.fixtures";

const HANDOVER: Readonly<
  Record<number, [number | null, number, number] | null>
> = {
  4181: [98.6, 98.9, 6120],
  4187: [71.2, 97.8, 5210],
  4190: null,
  4183: [97.9, 98.4, 3870],
  4189: [95.1, 97.2, 2240],
  5182: [null, 98.1, 0],
};

export const neighboursNr04122: CellNeighbours = {
  cell_id: CELL_NR04122,
  day: AS_OF,
  data: NEIGHBOUR_CELLS.map(([id, name, site, state]) => {
    const figures = HANDOVER[id] ?? null;
    return {
      cell: { id, name },
      site,
      state,
      handover: figures
        ? { value: figures[0], normal: figures[1], attempts: figures[2] }
        : null,
    };
  }),
  findings: [
    {
      kind: "failing_handover_pair",
      cell: { id: 4187, name: "NR_0413_3" },
      value: 71.2,
      normal: 97.8,
      unit: "%",
      day: AS_OF,
    },
    {
      kind: "neighbour_outage",
      cell: { id: 4190, name: "NR_0415_1" },
      value: null,
      normal: null,
      unit: null,
      day: AS_OF,
    },
    {
      kind: "overshooting",
      cell: { id: 4189, name: "NR_0414_2" },
      value: 3.4,
      normal: 1.2,
      unit: "km",
      day: AS_OF,
    },
  ],
};

export const neighboursNone: CellNeighbours = {
  cell_id: CELL_NR04122,
  day: AS_OF,
  data: [],
  findings: [],
};
// D5's neighbours on 17 Nov (D5 §6): E6's ring first, handover to each with its normal, and the day's three findings; or none.
