import type { ChangeRow, ChangeVerdictState } from "../schemas/changes-schema";
import { cellCatalogue, cellOf } from "./changes-cells.fixtures";
import { PSCELL_KPI } from "./changes-kpis.fixtures";
import { AZIZ, HADDAD, namedChanges } from "./changes-named.fixtures";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const FIRST_DONE = Date.parse("2026-11-15T06:00:00Z");
const PLANNED_AT = "2026-11-25T07:00:00Z";

const WHAT = [
  "Tilt +1° on {cell}",
  "Power +2 dB on {cell}",
  "Neighbour list update on {cell}",
  "PCI change on {cell}",
  "Handover offset on {cell}",
  "Feeder repaired on site {site}",
  "Parameter audit on site {site}",
];

const SEEDED_FIRST = [
  "NR_0412_1",
  "NR_0412_3",
  "NR_0174_1",
  "NR_0174_2",
  "NR_0174_3",
  "NR_0412_2",
];

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

const random = seeded(20_261_118);
const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(random() * items.length)] as T;

const iso = (time: number) =>
  new Date(time).toISOString().replace(".000Z", "Z");

const uuid = (index: number) =>
  `019a8e10-0000-7000-8000-${String(index).padStart(12, "0")}`;

const DECIDED: readonly ChangeVerdictState[] = [
  ...Array<ChangeVerdictState>(20).fill("pass"),
  ...Array<ChangeVerdictState>(16).fill("fail"),
  ...Array<ChangeVerdictState>(12).fill("not_enough_data"),
].sort(() => random() - 0.5);

const STATES: readonly (ChangeVerdictState | "planned")[] = [
  "planned",
  "checking",
  "checking",
  ...Array<ChangeVerdictState>(5).fill("waiting_for_window"),
  ...DECIDED,
];

function cellsFor(index: number) {
  const first = SEEDED_FIRST[index] ?? pick(cellCatalogue).name;
  const [, site = "0000"] = first.split("_");
  const siteWide = index >= SEEDED_FIRST.length && random() < 0.25;
  const names = siteWide ? [1, 2, 3].map((s) => `NR_${site}_${s}`) : [first];
  return {
    site,
    cells: names.map(cellOf).map(({ id, name }) => ({ id, name })),
  };
}

function originFor(index: number) {
  if (index % 3 === 0) {
    return {
      origin: "email" as const,
      email_id: uuid(900 + index),
      registered_by: null,
    };
  }
  const registered_by = index % 2 ? AZIZ : HADDAD;
  return { origin: "workspace" as const, email_id: null, registered_by };
}

function generated(index: number): ChangeRow {
  const state = STATES[index] ?? "pass";
  const planned = state === "planned";
  const { site, cells } = cellsFor(index);
  const summary = pick(WHAT)
    .replace("{cell}", cells[0]?.name ?? "")
    .replace("{site}", site);
  const done = FIRST_DONE - index * 13 * HOUR_MS;
  const window_days = state === "waiting_for_window" ? 14 : pick([3, 3, 5, 7]);
  const end = done + window_days * DAY_MS;
  const decided =
    state === "pass" || state === "fail" || state === "not_enough_data";
  return {
    id: uuid(index + 1),
    summary,
    ticket_ref: index % 5 === 4 ? null : `CR-${2200 - index}`,
    status: planned ? "planned" : "done",
    planned_at: planned ? PLANNED_AT : null,
    done_at: planned ? null : iso(done),
    window_days,
    after_window_end: planned ? null : iso(end),
    cell_count: cells.length,
    cells,
    target_kpi: index % 4 === 1 ? { ...PSCELL_KPI } : null,
    verdict_state: planned ? "waiting_for_window" : state,
    accepted:
      decided && index % 3 !== 2
        ? { by: AZIZ, at: iso(end + 2 * HOUR_MS) }
        : null,
    ...originFor(index),
    registered_at: iso(
      (planned ? Date.parse(PLANNED_AT) - 5 * DAY_MS : done) + 20 * 60_000,
    ),
  };
}

const sortKey = (row: ChangeRow) => row.done_at ?? row.planned_at ?? "";

export const changesNorth: readonly ChangeRow[] = [
  ...namedChanges,
  ...Array.from({ length: 56 }, (_, index) => generated(index)),
].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
// D9's 60 changes in North (D9 §6): the four named rows and 56 on a fixed seed, newest first, waiting 9, passed 21, failed 17, too few 13.
