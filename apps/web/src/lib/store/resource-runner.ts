import { now as clockNow } from "@/lib/clock";
import type { Resource } from "@/lib/store/resource";
import {
  defaultIsEmpty,
  type Fetched,
  holdsData,
  settledResource,
} from "@/lib/store/resource-transitions";
import {
  applyAnswer,
  requestRefresh,
  resetRun,
  type ResourceFetch,
  type RunState,
  startRun,
  type Subscribe,
} from "@/lib/store/run-state";

export type {
  FetchContext,
  ResourceFetch,
  Subscribe,
} from "@/lib/store/run-state";

export interface RunnerOptions<T> {
  isEmpty?: (data: T) => boolean;
  invalidatedBy?: Subscribe;
  now?: () => number;
}

export interface Runner<T> {
  load(): Promise<void>;
  refresh(): Promise<void>;
  reset(): void;
  epoch(): number;
  apply(fetched: Fetched<T>, epoch: number): void;
}

export function createRunner<T>(
  fetch: ResourceFetch<T>,
  options: RunnerOptions<T>,
  read: () => Resource<T>,
  write: (resource: Resource<T>) => void,
): Runner<T> {
  const isEmpty = options.isEmpty ?? defaultIsEmpty;
  const now = options.now ?? clockNow;
  const state: RunState<T> = {
    fetch,
    read,
    write,
    settled: (fetched) =>
      settledResource(fetched, isEmpty(fetched.data), now()),
    invalidatedBy: options.invalidatedBy,
    generation: 0,
    epoch: 0,
    inflight: null,
    controller: null,
    unsubscribe: null,
    dirty: false,
  };
  const load = () =>
    state.inflight ?? (holdsData(read()) ? Promise.resolve() : startRun(state));
  return {
    load,
    refresh: () => requestRefresh(state),
    reset: () => resetRun(state),
    epoch: () => state.epoch,
    apply: (fetched, epoch) => applyAnswer(state, fetched, epoch),
  };
}
// Runs loads: drops a repeated load, refetches once for a refresh asked mid-request, ignores late answers after a reset.
