import type {
  MarkedPointRow,
  MetaRow,
  OutboxItem,
  ResultRow,
  SampleRow,
  SessionRow,
  VisitRow,
} from "./rows";
import type { TableSpec } from "./table";

const table = (name: string, columns: string[]) =>
  [
    `CREATE TABLE ${name} (id TEXT PRIMARY KEY NOT NULL`,
    ...columns.map((column) => `, ${column}`),
    ", body TEXT NOT NULL);",
  ].join("");

export const MIGRATIONS: readonly string[] = [
  [
    table("visits", ["state TEXT"]),
    table("sessions", ["visit_id TEXT", "state TEXT"]),
    "CREATE INDEX sessions_visit ON sessions (visit_id);",
    table("samples", ["session_id TEXT"]),
    "CREATE INDEX samples_session ON samples (session_id);",
    table("results", ["session_id TEXT"]),
    "CREATE INDEX results_session ON results (session_id);",
    table("marked_points", ["session_id TEXT"]),
    "CREATE INDEX marked_points_session ON marked_points (session_id);",
    table("outbox", ["kind TEXT", "state TEXT", "ref_id TEXT"]),
    "CREATE INDEX outbox_state ON outbox (state);",
    table("meta", []),
  ].join("\n"),
];

export const visitsSpec: TableSpec<VisitRow, "state"> = {
  name: "visits",
  columns: ["state"],
  index: (row) => ({ state: row.state }),
};

export const sessionsSpec: TableSpec<SessionRow, "visit_id" | "state"> = {
  name: "sessions",
  columns: ["visit_id", "state"],
  index: (row) => ({ visit_id: row.visit_id, state: row.state }),
};

export const samplesSpec: TableSpec<SampleRow, "session_id"> = {
  name: "samples",
  columns: ["session_id"],
  index: (row) => ({ session_id: row.session_id }),
};

export const resultsSpec: TableSpec<ResultRow, "session_id"> = {
  name: "results",
  columns: ["session_id"],
  index: (row) => ({ session_id: row.session_id }),
};

export const markedSpec: TableSpec<MarkedPointRow, "session_id"> = {
  name: "marked_points",
  columns: ["session_id"],
  index: (row) => ({ session_id: row.session_id }),
};

export const outboxSpec: TableSpec<OutboxItem, "kind" | "state" | "ref_id"> = {
  name: "outbox",
  columns: ["kind", "state", "ref_id"],
  index: (row) => ({ kind: row.kind, state: row.state, ref_id: row.ref_id }),
};

export const metaSpec: TableSpec<MetaRow, never> = {
  name: "meta",
  columns: [],
  index: () => ({}),
};
// The local store's schema: the migrations in order (PRAGMA user_version counts them) and each table's indexed columns.
