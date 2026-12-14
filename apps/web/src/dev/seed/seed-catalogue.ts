import { fileFormatsKpisFixtures } from "@/features/admin/mocks/file-formats-kpis.fixtures";
import { UPLOADS_SOURCE } from "@/features/admin/mocks/file-formats-sources.fixtures";
import { columnMapsFixtures } from "@/features/admin/mocks/column-maps.fixtures";
import {
  groupsFixtures,
  kpisFixtures,
} from "@/features/analyses/mocks/start-reads.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type {
  SeedColumnMap,
  SeedGroup,
  SeedKpi,
  SeedMapColumn,
  SeedSource,
} from "./seed-load-types";

export const MAP_ID = "019a6f33-5e6f-7a7b-8c8d-9e0f1a2b3c45";
const MAP = columnMapsFixtures.huaweiNrDaily;
const J8_CODE: Readonly<Record<string, string>> = {
  cell_availability: "availability",
  sgnb_addition_sr: "sgnb_add_sr",
};
const ratioAggregate = "ratio";

const e2Code = (code: string) => J8_CODE[code] ?? code;
const j8Kpis = fileFormatsKpisFixtures.exportKpis.data;
const j8Of = (code: string) =>
  j8Kpis.find((each) => e2Code(each.code) === code);

export const kpis = (): SeedKpi[] =>
  kpisFixtures.catalogue.data.map((kpi) => {
    const formula = j8Of(kpi.code);
    return {
      workspace: NORTH.id,
      slot: kpi.slot,
      code: kpi.code,
      name: kpi.name,
      unit: kpi.unit,
      better: kpi.better,
      agg: formula?.agg ?? ratioAggregate,
      weight_slot: null,
      alarm_at: formula?.alarm_at ?? null,
    };
  });

export const groups = (): SeedGroup[] =>
  groupsFixtures.list.data.map(({ id, kind, name }) => ({
    id,
    workspace: NORTH.id,
    kind,
    name,
  }));

export const sources = (): SeedSource[] => [
  {
    id: UPLOADS_SOURCE,
    workspace: NORTH.id,
    kind: "upload",
    name: "Uploads",
    created_at: MAP.saved_at ?? "",
  },
];

function slotOf(j8Slot: number | undefined): number | null {
  const code = j8Kpis.find((each) => each.slot === j8Slot)?.code;
  const kpi = kpisFixtures.catalogue.data.find(
    (each) => each.code === e2Code(code ?? ""),
  );
  return kpi?.slot ?? null;
}

const column = ({
  header,
  target,
}: (typeof MAP.columns)[number]): SeedMapColumn => ({
  header,
  kind: target?.kind ?? null,
  slot: target?.kind.startsWith("kpi_")
    ? slotOf(target.slot ?? undefined)
    : null,
});

export const columnMaps = (): SeedColumnMap[] => [
  {
    id: MAP_ID,
    workspace: NORTH.id,
    source: UPLOADS_SOURCE,
    version: 1,
    vendor_pack: MAP.vendor_pack?.code ?? null,
    columns: MAP.columns.map(column),
    saved_at: MAP.saved_at ?? "",
  },
];

// The KPI catalogue and groups of E2, the upload source and J8's Huawei NR daily map with its slots set to E2's catalogue.
