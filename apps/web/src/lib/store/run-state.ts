import { failureOf } from "@/lib/errors/report-error";
import { idleResource, type Resource } from "@/lib/store/resource";
import {
  failedResource,
  type Fetched,
  startedResource,
} from "@/lib/store/resource-transitions";

export interface FetchContext {
  signal: AbortSignal;
}

export type ResourceFetch<T> = (context: FetchContext) => Promise<Fetched<T>>;

export type Subscribe = (listener: () => void) => () => void;

export interface RunState<T> {
  fetch: ResourceFetch<T>;
  read: () => Resource<T>;
  write: (resource: Resource<T>) => void;
  settled: (fetched: Fetched<T>) => Resource<T>;
  invalidatedBy: Subscribe | undefined;
  generation: number;
  epoch: number;
  inflight: Promise<void> | null;
  controller: AbortController | null;
  unsubscribe: (() => void) | null;
  dirty: boolean;
}

export function stopRun<T>(state: RunState<T>) {
  state.generation += 1;
  state.dirty = false;
  state.controller?.abort();
  state.controller = null;
  state.inflight = null;
}

function afterRun<T>(state: RunState<T>, ticket: number) {
  if (ticket !== state.generation) return undefined;
  state.inflight = null;
  state.controller = null;
  if (!state.dirty) return undefined;
  state.dirty = false;
  return startRun(state);
}

export function startRun<T>(state: RunState<T>): Promise<void> {
  const ticket = ++state.generation;
  const own = new AbortController();
  state.controller = own;
  state.write(startedResource(state.read()));
  followInvalidation(state);
  const settle = (next: () => Resource<T>) => {
    if (ticket === state.generation) state.write(next());
  };
  const running = state
    .fetch({ signal: own.signal })
    .then(
      (fetched) => settle(() => state.settled(fetched)),
      (error: unknown) =>
        settle(() => failedResource(state.read(), failureOf(error))),
    )
    .then(() => afterRun(state, ticket));
  state.inflight = running;
  return running;
}

export function requestRefresh<T>(state: RunState<T>): Promise<void> {
  if (!state.inflight) return startRun(state);
  state.dirty = true;
  return state.inflight;
}

function followInvalidation<T>(state: RunState<T>) {
  if (state.unsubscribe || !state.invalidatedBy) return;
  state.unsubscribe = state.invalidatedBy(() => {
    if (state.read().status !== "idle") void requestRefresh(state);
  });
}

export function resetRun<T>(state: RunState<T>) {
  stopRun(state);
  state.epoch += 1;
  state.unsubscribe?.();
  state.unsubscribe = null;
  state.write(idleResource<T>());
}

export function applyAnswer<T>(
  state: RunState<T>,
  fetched: Fetched<T>,
  epoch: number,
) {
  if (epoch !== state.epoch) return;
  stopRun(state);
  state.write(state.settled(fetched));
}
// A resource's run state and its steps: start, a refresh asked mid-request run once after it, reset, and a write's answer applied.
