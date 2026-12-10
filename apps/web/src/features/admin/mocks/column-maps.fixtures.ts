import type {
  ColumnMap,
  ColumnTarget,
  MappedColumn,
} from "../schemas/column-map-schema";
import {
  LAST_FILE,
  MAILBOX_SOURCE,
  NEW_FILE,
  UPLOADS_SOURCE,
} from "./file-formats-sources.fixtures";

type Kind = ColumnTarget["kind"];

const column = (
  header: string,
  example: string | null,
  kind: Kind | null,
  slot: number | null = null,
): MappedColumn => ({
  header,
  example,
  target: kind ? { kind, slot } : null,
  state:
    kind === null ? "not_mapped" : kind === "ignored" ? "ignored" : "mapped",
  mapped_in_version: null,
});

const counters = (
  name: string,
  figures: [string, string, string],
  slot: number,
) => [
  column(`${name} Success Rate (%)`, figures[0], "kpi_value", slot),
  column(`${name} Successes`, figures[1], "kpi_numerator", slot),
  column(`${name} Attempts`, figures[2], "kpi_denominator", slot),
];

const BASE: MappedColumn[] = [
  column("Date", "2026-11-17", "date"),
  column("Cell Name", "NR_0412_2", "cell"),
  ...counters("PSCell Change", ["51.5", "5110", "9922"], 4),
  ...counters("SgNB Addition", ["97.8", "8802", "9000"], 5),
  ...counters("RRC Setup", ["99.2", "24800", "25000"], 2),
  column("DL User Throughput (Mbps)", "142.6", "kpi_value", 6),
  column("Cell Availability (%)", "100", "kpi_value", 1),
  column("Call Drop Rate (%)", "0.4", "kpi_value", 3),
  column("Call Drops", "38", "kpi_numerator", 3),
  column("Call Attempts", "9500", "kpi_denominator", 3),
];

const huaweiNrDaily: ColumnMap = {
  source_id: MAILBOX_SOURCE,
  version: 3,
  saved_at: "2026-11-12T06:45:00Z",
  saved_by: { id: "019a6f40-1b2c-7d3e-8f4a-5b6c7d8e9f01", name: "Lina Haddad" },
  vendor_pack: { code: "huawei_nr_daily", label: "Huawei NR daily" },
  last_file: {
    file_id: LAST_FILE,
    name: "KPI_NR_17Nov.xlsx",
    received_at: "2026-11-18T03:12:00Z",
    state: "loaded",
  },
  columns: BASE,
  allowed_actions: ["save", "test"],
  withheld_actions: [],
};

const availability = BASE.find((each) =>
  each.header.startsWith("Cell Availability"),
);

const unmappedColumns: ColumnMap = {
  ...huaweiNrDaily,
  columns: [
    ...BASE.filter((each) => each !== availability),
    column("Site Name", "Site 0412", "ignored"),
    column("NR DL PRB Usage (%)", "63.2", null),
    column("Avg CQI", "11.4", null),
    column("Max RRC Users", "212", null),
    ...(availability
      ? [
          {
            ...availability,
            example: null,
            state: "not_in_file" as const,
            mapped_in_version: 2,
          },
        ]
      : []),
  ],
};

const formatNotRecognised: ColumnMap = {
  ...huaweiNrDaily,
  vendor_pack: null,
  last_file: {
    file_id: NEW_FILE,
    name: "KPI_NR_18Nov_new.xlsx",
    received_at: "2026-11-19T03:20:00Z",
    state: "failed",
  },
  columns: [
    column("DATE_ID", "20261118", null),
    column("NE_NAME", "NR_0412_2", null),
    column("PSCELL_CHG_SR", "52.1", null),
    column("PSCELL_CHG_SUCC", "5170", null),
    column("PSCELL_CHG_ATT", "9923", null),
    column("DL_THRP_MBPS", "139.8", null),
  ],
};

const rateWithoutCounters: ColumnMap = {
  ...huaweiNrDaily,
  columns: BASE.map((each) =>
    each.target?.slot === 5 && each.target.kind !== "kpi_value"
      ? { ...each, target: { kind: "ignored", slot: null }, state: "ignored" }
      : each,
  ),
};

const noFileYet: ColumnMap = {
  ...huaweiNrDaily,
  source_id: UPLOADS_SOURCE,
  version: 1,
  saved_at: null,
  saved_by: null,
  last_file: null,
  columns: [],
  allowed_actions: ["save"],
  withheld_actions: [],
};

export const columnMapsFixtures = {
  huaweiNrDaily,
  unmappedColumns,
  formatNotRecognised,
  rateWithoutCounters,
  noFileYet,
} satisfies Record<string, ColumnMap>;
// Mock only: J8's column maps, the Huawei NR daily workbook's 16 mapped columns, three more not mapped, a file not recognised, none yet.
