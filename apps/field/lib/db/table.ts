export type Cell = string | number | null;

export type TableSpec<T extends { id: string }, C extends string> = {
  name: string;
  columns: readonly C[];
  index: (row: T) => Record<C, Cell>;
};

export type Table<T extends { id: string }, C extends string> = {
  put: (row: T) => Promise<void>;
  get: (id: string) => Promise<T | null>;
  where: (column: C, value: string | number) => Promise<T[]>;
  all: () => Promise<T[]>;
  remove: (id: string) => Promise<void>;
  removeWhere: (column: C, value: string | number) => Promise<void>;
  count: (column: C, value: string | number) => Promise<number>;
};

export type Adapter = {
  kind: "sqlite" | "memory";
  table: <T extends { id: string }, C extends string>(
    spec: TableSpec<T, C>,
  ) => Table<T, C>;
  close: () => Promise<void>;
};
// The local store's shape: a table spec with its indexed columns, the table calls every repository uses, and the adapter that serves them.
