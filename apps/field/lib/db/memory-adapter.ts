import type { Adapter, Cell, Table, TableSpec } from "./table";

type Stored = { columns: Record<string, Cell>; body: string };

function memoryTable<T extends { id: string }, C extends string>(
  rows: Map<string, Stored>,
  spec: TableSpec<T, C>,
): Table<T, C> {
  const parse = (stored: Stored) => JSON.parse(stored.body) as T;
  const matching = (column: C, value: string | number) =>
    [...rows.entries()].filter(
      ([, stored]) => stored.columns[column] === value,
    );
  return {
    put: async (row) => {
      rows.set(row.id, { columns: spec.index(row), body: JSON.stringify(row) });
    },
    get: async (id) => {
      const stored = rows.get(id);
      return stored ? parse(stored) : null;
    },
    where: async (column, value) =>
      matching(column, value).map(([, stored]) => parse(stored)),
    all: async () => [...rows.values()].map(parse),
    remove: async (id) => {
      rows.delete(id);
    },
    removeWhere: async (column, value) => {
      for (const [id] of matching(column, value)) rows.delete(id);
    },
    count: async (column, value) => matching(column, value).length,
  };
}

export function memoryAdapter(): Adapter {
  const tables = new Map<string, Map<string, Stored>>();
  return {
    kind: "memory",
    table: (spec) => {
      const rows = tables.get(spec.name) ?? new Map<string, Stored>();
      tables.set(spec.name, rows);
      return memoryTable(rows, spec);
    },
    close: async () => {
      tables.clear();
    },
  };
}
// The local store in memory for mock mode and tests: SQLite's tables and calls, rows kept as JSON.
