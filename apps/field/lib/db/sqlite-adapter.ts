import type { SQLiteDatabase } from "expo-sqlite";

import { MIGRATIONS } from "./schema";
import type { Adapter, Cell, Table, TableSpec } from "./table";

export type SqlRunner = Pick<
  SQLiteDatabase,
  "execAsync" | "runAsync" | "getAllAsync" | "getFirstAsync" | "closeAsync"
>;

type BodyRow = { body: string };

const readBody = <T>(row: BodyRow) => JSON.parse(row.body) as T;

function upsertSql(name: string, columns: readonly string[]): string {
  const all = ["id", ...columns, "body"];
  const marks = all.map(() => "?").join(", ");
  const updates = all
    .slice(1)
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");
  return `INSERT INTO ${name} (${all.join(", ")}) VALUES (${marks}) ON CONFLICT(id) DO UPDATE SET ${updates}`;
}

type Reads<T extends { id: string }, C extends string> = Pick<
  Table<T, C>,
  "get" | "where" | "all" | "count"
>;

function sqlWrites<T extends { id: string }, C extends string>(
  db: SqlRunner,
  spec: TableSpec<T, C>,
): Omit<Table<T, C>, keyof Reads<T, C>> {
  const upsert = upsertSql(spec.name, spec.columns);
  return {
    put: async (row) => {
      const index = spec.index(row);
      const values: Cell[] = spec.columns.map((column) => index[column]);
      await db.runAsync(upsert, [row.id, ...values, JSON.stringify(row)]);
    },
    remove: async (id) => {
      await db.runAsync(`DELETE FROM ${spec.name} WHERE id = ?`, [id]);
    },
    removeWhere: async (column, value) => {
      await db.runAsync(`DELETE FROM ${spec.name} WHERE ${column} = ?`, [
        value,
      ]);
    },
  };
}

function sqlReads<T extends { id: string }, C extends string>(
  db: SqlRunner,
  spec: TableSpec<T, C>,
): Reads<T, C> {
  const parse = (rows: BodyRow[]) => rows.map((row) => readBody<T>(row));
  const select = `SELECT body FROM ${spec.name}`;
  return {
    get: async (id) => {
      const row = await db.getFirstAsync<BodyRow>(`${select} WHERE id = ?`, [
        id,
      ]);
      return row ? readBody<T>(row) : null;
    },
    where: async (column, value) =>
      parse(
        await db.getAllAsync<BodyRow>(
          `${select} WHERE ${column} = ? ORDER BY rowid`,
          [value],
        ),
      ),
    all: async () =>
      parse(await db.getAllAsync<BodyRow>(`${select} ORDER BY rowid`, [])),
    count: async (column, value) => {
      const row = await db.getFirstAsync<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${spec.name} WHERE ${column} = ?`,
        [value],
      );
      return row?.n ?? 0;
    },
  };
}

export async function migrate(db: SqlRunner): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
    [],
  );
  const from = row?.user_version ?? 0;
  for (let version = from; version < MIGRATIONS.length; version += 1) {
    await db.execAsync(
      `BEGIN;\n${MIGRATIONS[version]}\nPRAGMA user_version = ${version + 1};\nCOMMIT;`,
    );
  }
  return MIGRATIONS.length;
}

export function sqliteAdapter(db: SqlRunner): Adapter {
  return {
    kind: "sqlite",
    table: (spec) => ({ ...sqlReads(db, spec), ...sqlWrites(db, spec) }),
    close: () => db.closeAsync(),
  };
}
// The local store on SQLite: an upsert, reads and deletes per table, and the migrations in order.
