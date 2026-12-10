import { createStore, type StoreApi } from "zustand";

import { idleResource, type Resource } from "@/lib/store/resource";
import {
  createRunner,
  type ResourceFetch,
  type RunnerOptions,
} from "@/lib/store/resource-runner";
import { createWriter, type WriteCall } from "@/lib/store/resource-writer";
import type { WriteOutcome, WriteRequest } from "@/lib/store/write";

export interface ResourceOptions<T> extends RunnerOptions<T> {
  newKey?: () => string;
}

export interface ResourceState<T> {
  resource: Resource<T>;
  load(): Promise<void>;
  refresh(): Promise<void>;
  reset(): void;
  write(
    intent: string,
    call: WriteCall<T>,
    request?: WriteRequest,
  ): Promise<WriteOutcome<T>>;
}

export type ResourceStore<T> = StoreApi<ResourceState<T>>;

const randomKey = () => crypto.randomUUID();

export function createResourceStore<T>(
  fetch: ResourceFetch<T>,
  options: ResourceOptions<T> = {},
): ResourceStore<T> {
  return createStore<ResourceState<T>>()((set, get) => {
    const read = () => get().resource;
    const runner = createRunner(fetch, options, read, (resource) =>
      set({ resource }),
    );
    const writer = createWriter(read, runner, options.newKey ?? randomKey);
    return {
      resource: idleResource<T>(),
      load: runner.load,
      refresh: runner.refresh,
      reset: runner.reset,
      write: writer.write,
    };
  });
}
// The store helper (06 §6.4): a zustand store per resource with one status shape, its loads, its refresh and its writes.
