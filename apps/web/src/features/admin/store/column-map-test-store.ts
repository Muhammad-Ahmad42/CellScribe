import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import type {
  ColumnMapUpdate,
  SourceTest,
  TestRejectedRow,
} from "../schemas/column-map-schema";
import { columnMapService } from "../services";
import type { SourceRef } from "../services/column-map-service";

export const TEST_POLL_MS = 250;

type Rejects = {
  rows: TestRejectedRow[];
  total: number;
  cursor: string | null;
  loading: boolean;
};

type Data = { test: SourceTest | null; starting: boolean; rejects: Rejects };

export type MappingTestState = Data & {
  start(body: ColumnMapUpdate): Promise<AppError | null>;
  showMore(): Promise<AppError | null>;
  clear(): void;
};

export type MappingTestStore = StoreApi<MappingTestState>;

type Context = {
  ref: SourceRef;
  get: () => MappingTestState;
  set: (part: Partial<Data>) => void;
  run: { epoch: number; held: { body: string; key: string } | null };
};

const NO_REJECTS: Rejects = {
  rows: [],
  total: 0,
  cursor: null,
  loading: false,
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function settle(ref: SourceRef, first: SourceTest) {
  let test = first;
  while (test.state === "running") {
    await wait(TEST_POLL_MS);
    test = await columnMapService.getTest(ref, test.id);
  }
  return test;
}

function keyFor({ run }: Context, body: ColumnMapUpdate) {
  const text = JSON.stringify(body);
  if (run.held?.body !== text)
    run.held = { body: text, key: crypto.randomUUID() };
  return run.held.key;
}

async function loadRejects(
  context: Context,
  test: SourceTest,
  cursor: string | null,
) {
  const page = await columnMapService.listRejects(context.ref, test.id, cursor);
  const held = context.get().rejects.rows;
  const rows = cursor ? [...held, ...page.data] : page.data;
  context.set({
    rejects: {
      rows,
      total: page.total,
      cursor: page.next_cursor,
      loading: false,
    },
  });
}

async function start(context: Context, body: ColumnMapUpdate) {
  const { ref, set, run } = context;
  const mine = ++run.epoch;
  set({ starting: true, test: null, rejects: NO_REJECTS });
  try {
    const options = { idempotencyKey: keyFor(context, body), ifMatch: null };
    const accepted = await columnMapService.test(ref, body, options);
    run.held = null;
    set({ test: accepted.test });
    const test = await settle(ref, accepted.test);
    if (mine !== run.epoch) return null;
    if (test.state === "problems") await loadRejects(context, test, null);
    set({ test, starting: false });
    return null;
  } catch (error) {
    if (mine === run.epoch) set({ starting: false, test: null });
    return asAppError(error);
  }
}

async function showMore(context: Context) {
  const { test, rejects } = context.get();
  if (!test || !rejects.cursor || rejects.loading) return null;
  context.set({ rejects: { ...rejects, loading: true } });
  try {
    await loadRejects(context, test, rejects.cursor);
    return null;
  } catch (error) {
    context.set({ rejects: { ...context.get().rejects, loading: false } });
    return asAppError(error);
  }
}

export function createMappingTestStore(ref: SourceRef): MappingTestStore {
  return createStore<MappingTestState>()((set, get) => {
    const context: Context = { ref, get, set, run: { epoch: 0, held: null } };
    return {
      test: null,
      starting: false,
      rejects: NO_REJECTS,
      start: (body) => start(context, body),
      showMore: () => showMore(context),
      clear: () => {
        context.run.epoch += 1;
        set({ test: null, starting: false, rejects: NO_REJECTS });
      },
    };
  });
}
// J8's test on the last file: started once per draft with its key, its steps read until it ends, and the rejected rows by page.
