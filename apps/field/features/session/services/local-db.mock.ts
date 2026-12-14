import type { Scenario } from "@/lib/mock/scenarios";

import type { SessionVariant } from "../lib/variants";
import type { SyncStep, TestResult } from "../schemas/results";
import type { FieldSession } from "../schemas/session";

export type MarkedRow = {
  number: number;
  taken_at: string;
  cell: string;
  rsrp: number | null;
};

export type LocalDb = {
  key: string;
  sessions: Map<string, FieldSession>;
  results: Map<string, TestResult[]>;
  marked: Map<string, MarkedRow[]>;
  sync: Map<string, { state: SyncStep; reason: string | null }>;
};

let db: LocalDb = empty("");

function empty(key: string): LocalDb {
  return {
    key,
    sessions: new Map(),
    results: new Map(),
    marked: new Map(),
    sync: new Map(),
  };
}

export function localDb(
  scenario: Scenario,
  variant: SessionVariant,
  seed: (fresh: LocalDb) => void,
): LocalDb {
  const key = `${scenario}:${variant}`;
  if (db.key !== key) {
    db = empty(key);
    seed(db);
  }
  return db;
}

export function resetLocalDb(): void {
  db = empty("");
}

let counter = 0;

export function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}
// The phone's local store on mock data: sessions, results, marked points and sync states, fresh for each scenario and fixture.
