import { UPLOADS_SOURCE } from "@/features/admin/mocks/file-formats-sources.fixtures";
import {
  FILE_LOAD_IDS,
  loadHealthFixtures,
} from "@/features/analyses/mocks/load-health.fixtures";
import { loadDaysFixtures } from "@/features/analyses/mocks/start-reads.fixtures";
import type { LoadDay } from "@/features/analyses/schemas/start-reads-schema";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { MAP_ID } from "./seed-catalogue";
import { f4Files } from "./seed-f4-files";
import { DAY, MINUTE, stamp, upload, uuid } from "./seed-load-parts";
import type { SeedHealth, SeedLoad, SeedUpload } from "./seed-load-types";

const KPI_SLOTS = [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3], [4, 5, 6], [7]] as const;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const templates = loadHealthFixtures.day17Nov.files.slice(
  0,
  FILE_LOAD_IDS.length,
);

function nameOn(template: string, day: string): string {
  const [, month = "1", date = "1"] = day.split("-");
  const label = `${date}${MONTHS[Number(month) - 1] ?? ""}`;
  return template.replace("17Nov", label).replace("17nov", label.toLowerCase());
}

const arrivalOf = (day: string) => Date.parse(`${day}T03:12:00Z`) + DAY;

function loadRow(
  day: LoadDay,
  kind: number,
  file: SeedUpload,
  id: string,
): SeedLoad {
  const template = templates[kind];
  const arrival = arrivalOf(day.day);
  return {
    id,
    workspace: NORTH.id,
    file: file.id,
    source: UPLOADS_SOURCE,
    column_map: MAP_ID,
    state: "loaded",
    failure_code: null,
    first_day: day.day,
    last_day: day.day,
    rows_read: template?.rows_read ?? null,
    rows_loaded: template?.rows_read ?? null,
    rows_rejected: 0,
    cells_expected: day.cells_expected,
    cells_reported: day.cells_reported,
    health_score: template?.health_score ?? null,
    slots: [...(KPI_SLOTS[kind] ?? [])],
    slash_zero: template?.slash_zero ?? 0,
    nil: template?.nil ?? 0,
    started_at: stamp(arrival + MINUTE),
    finished_at: stamp(arrival + 4 * MINUTE),
  };
}

function dayRows(day: LoadDay, dayIndex: number) {
  return templates.map((template, kind) => {
    const index = dayIndex * templates.length + kind;
    const received = stamp(arrivalOf(day.day));
    const name = nameOn(template.file_name, day.day);
    const file = upload(
      uuid(1, index),
      name,
      { state: "loaded", received_at: received },
      template.rows_read,
    );
    const id = dayIndex === 0 ? FILE_LOAD_IDS[kind] : undefined;
    return { file, load: loadRow(day, kind, file, id ?? uuid(2, index)) };
  });
}

const days = () => loadDaysFixtures.recent.data.flatMap(dayRows);

export const files = (): SeedUpload[] => [
  ...f4Files().map((each) => each.file),
  ...days().map((each) => each.file),
];

export const loads = (): SeedLoad[] => [
  ...f4Files().flatMap((each) => (each.load ? [each.load] : [])),
  ...days().map((each) => each.load),
];

export function health(): SeedHealth[] {
  return loadDaysFixtures.recent.data.map((day) => {
    const expected = day.cells_expected ?? 0;
    const score = day.health_score ?? 0;
    return {
      workspace: NORTH.id,
      source: UPLOADS_SOURCE,
      day: day.day,
      score,
      expected,
      reported: day.cells_reported,
      usable: Math.round((score * expected) / 100),
      computed_at: stamp(arrivalOf(day.day) + 5 * MINUTE),
    };
  });
}

// The files, loads and data-health rows of the seed: F4's files of 18 Nov and the four files of each loaded day of E2.
