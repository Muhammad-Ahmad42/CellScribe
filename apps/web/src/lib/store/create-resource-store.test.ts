import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors/as-app-error";
import { createResourceStore } from "@/lib/store/create-resource-store";
import type { FetchContext, Subscribe } from "@/lib/store/resource-runner";
import type { Fetched } from "@/lib/store/resource-transitions";

interface Count {
  count: number;
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function countStore(fetch: (context: FetchContext) => Promise<Fetched<Count>>) {
  return createResourceStore(fetch, {
    isEmpty: (data) => data.count === 0,
    now: () => 1000,
  });
}

describe("the store helper (06 §6.4)", () => {
  it("starts idle and settles as ready with its version and load time", async () => {
    const store = countStore(async () => ({
      data: { count: 3 },
      version: '"v1"',
    }));
    expect(store.getState().resource.status).toBe("idle");
    await store.getState().load();
    expect(store.getState().resource).toMatchObject({
      status: "ready",
      data: { count: 3 },
      version: '"v1"',
      loadedAt: 1000,
    });
  });

  it("shows loading while the first request runs", () => {
    const store = countStore(() => deferred<Fetched<Count>>().promise);
    void store.getState().load();
    expect(store.getState().resource.status).toBe("loading");
  });

  it("drops a load that repeats one still running", async () => {
    const pending = deferred<Fetched<Count>>();
    const fetch = vi.fn(() => pending.promise);
    const store = countStore(fetch);
    const first = store.getState().load();
    const second = store.getState().load();
    pending.resolve({ data: { count: 1 } });
    await Promise.all([first, second]);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("does not refetch once loaded, so data survives page moves", async () => {
    const fetch = vi.fn(async () => ({ data: { count: 3 } }));
    const store = countStore(fetch);
    await store.getState().load();
    await store.getState().load();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("sets empty when the feature's isEmpty says so", async () => {
    const store = countStore(async () => ({ data: { count: 0 } }));
    await store.getState().load();
    expect(store.getState().resource.status).toBe("empty");
  });

  it("carries the stale and partial marks from the answer", async () => {
    const stale = { lastArrivedAt: "2026-11-17T06:12:00Z", expectedBy: null };
    const partial = { missing: ["file-3"] };
    const store = countStore(async () => ({
      data: { count: 3 },
      stale,
      partial,
    }));
    await store.getState().load();
    expect(store.getState().resource).toMatchObject({ stale, partial });
  });

  it("fails a first load with the error state", async () => {
    const failure = appError("unavailable", { status: 503 });
    const store = countStore(() => Promise.reject(failure));
    await store.getState().load();
    expect(store.getState().resource).toMatchObject({
      status: "error",
      data: null,
      error: failure,
    });
  });

  it("keeps the data on a failed refresh and marks it refreshing meanwhile", async () => {
    const later = deferred<Fetched<Count>>();
    const fetch = vi
      .fn<(context: FetchContext) => Promise<Fetched<Count>>>()
      .mockResolvedValueOnce({ data: { count: 3 } })
      .mockReturnValueOnce(later.promise);
    const store = countStore(fetch);
    await store.getState().load();
    const refreshing = store.getState().refresh();
    expect(store.getState().resource).toMatchObject({
      status: "ready",
      refreshing: true,
    });
    later.reject(new Error("dropped"));
    await refreshing;
    expect(store.getState().resource).toMatchObject({
      status: "ready",
      data: { count: 3 },
      refreshing: false,
      error: { kind: "defect" },
    });
  });

  it("retries a failed load with load()", async () => {
    const fetch = vi
      .fn<(context: FetchContext) => Promise<Fetched<Count>>>()
      .mockRejectedValueOnce(appError("unavailable"))
      .mockResolvedValueOnce({ data: { count: 2 } });
    const store = countStore(fetch);
    await store.getState().load();
    await store.getState().load();
    expect(store.getState().resource.status).toBe("ready");
  });

  it("returns to idle on reset, aborts the request and ignores its late answer", async () => {
    const pending = deferred<Fetched<Count>>();
    const seen: { signal: AbortSignal | null } = { signal: null };
    const store = countStore((context) => {
      seen.signal = context.signal;
      return pending.promise;
    });
    const loading = store.getState().load();
    store.getState().reset();
    pending.resolve({ data: { count: 9 } });
    await loading;
    expect(seen.signal?.aborted).toBe(true);
    expect(store.getState().resource.status).toBe("idle");
  });

  it("refetches when its invalidation source fires, once it has loaded", async () => {
    let fire: () => void = () => undefined;
    const invalidatedBy: Subscribe = (listener) => {
      fire = listener;
      return () => undefined;
    };
    const fetch = vi.fn(async () => ({ data: { count: 3 } }));
    const store = createResourceStore(fetch, { invalidatedBy });
    fire();
    expect(fetch).not.toHaveBeenCalled();
    await store.getState().load();
    fire();
    await Promise.resolve();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
// Tests the store helper's rules: statuses, repeated requests, empty, marks, failed refresh, reset and invalidation.
