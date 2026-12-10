import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors/as-app-error";
import { createResourceStore } from "@/lib/store/create-resource-store";
import type { WriteCall } from "@/lib/store/resource-writer";
import type { WriteOptions } from "@/lib/store/write";

interface Item {
  state: string;
}

function itemStore() {
  let next = 0;
  const fetch = vi.fn(async () => ({
    data: { state: "waiting" },
    version: '"v1"',
  }));
  const store = createResourceStore(fetch, {
    newKey: () => `key-${(next += 1)}`,
  });
  return { store, fetch };
}

function recorder(outcomes: Array<() => Promise<unknown>>) {
  const seen: WriteOptions[] = [];
  const call: WriteCall<Item> = (options) => {
    seen.push(options);
    const outcome = outcomes.shift();
    return (outcome?.() ?? Promise.resolve(null)) as ReturnType<
      WriteCall<Item>
    >;
  };
  return { seen, call };
}

describe("writes (06 §6.4)", () => {
  it("sends one Idempotency-Key per intent and If-Match with the version held", async () => {
    const { store } = itemStore();
    await store.getState().load();
    const { seen, call } = recorder([
      async () => ({ data: { state: "approved" }, version: '"v2"' }),
    ]);
    const outcome = await store.getState().write("decide:a1:approve", call);
    expect(seen).toEqual([{ idempotencyKey: "key-1", ifMatch: '"v1"' }]);
    expect(outcome).toEqual({ ok: true, data: { state: "approved" } });
    expect(store.getState().resource).toMatchObject({
      data: { state: "approved" },
      version: '"v2"',
    });
  });

  it("reuses the key on a retry after a time-out or rate limit", async () => {
    const { store } = itemStore();
    const { seen, call } = recorder([
      () => Promise.reject(appError("unavailable")),
      () => Promise.reject(appError("rate_limited", { retryAfter: 5 })),
      async () => ({ data: { state: "approved" } }),
    ]);
    await store.getState().write("decide:a1:approve", call);
    await store.getState().write("decide:a1:approve", call);
    await store.getState().write("decide:a1:approve", call);
    expect(seen.map((options) => options.idempotencyKey)).toEqual([
      "key-1",
      "key-1",
      "key-1",
    ]);
  });

  it("never reuses a key with another body, and keeps it for the same one", async () => {
    const { store } = itemStore();
    const { seen, call } = recorder([
      () => Promise.reject(appError("unavailable")),
      () => Promise.reject(appError("unavailable")),
      async () => ({ data: { state: "approved" } }),
    ]);
    const send = (hash: string) =>
      store.getState().write("approve", call, { body: { hash } });
    await send("one");
    await send("two");
    await send("one");
    expect(seen.map((options) => options.idempotencyKey)).toEqual([
      "key-1",
      "key-2",
      "key-1",
    ]);
  });

  it("makes a new key for the next action once one succeeds or is refused", async () => {
    const { store } = itemStore();
    const { seen, call } = recorder([
      async () => ({ data: { state: "approved" } }),
      () => Promise.reject(appError("validation", { status: 422 })),
      async () => null,
    ]);
    await store.getState().write("save", call);
    await store.getState().write("save", call);
    await store.getState().write("save", call);
    expect(seen.map((options) => options.idempotencyKey)).toEqual([
      "key-1",
      "key-2",
      "key-3",
    ]);
  });

  it("drops a repeated write of the same intent while it runs", async () => {
    const { store } = itemStore();
    const { seen, call } = recorder([
      async () => ({ data: { state: "approved" } }),
    ]);
    const first = store.getState().write("decide:a1:approve", call);
    const second = store.getState().write("decide:a1:approve", call);
    expect(second).toBe(first);
    await first;
    expect(seen).toHaveLength(1);
  });

  it("turns a 412 into a conflict and keeps the data", async () => {
    const { store } = itemStore();
    await store.getState().load();
    const { call } = recorder([
      () => Promise.reject(appError("defect", { status: 412, traceId: "t1" })),
    ]);
    const outcome = await store.getState().write("decide:a1:approve", call);
    expect(outcome).toMatchObject({
      ok: false,
      error: { kind: "conflict", traceId: "t1" },
    });
    expect(store.getState().resource.data).toEqual({ state: "waiting" });
  });

  it("refreshes when the write answers with no data", async () => {
    const { store, fetch } = itemStore();
    await store.getState().load();
    const { call } = recorder([async () => null]);
    await store.getState().write("archive", call);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("writes and the store's life (06 §6.4)", () => {
  it("refreshes after a running load when a write answers with no data", async () => {
    let open: (value: { data: Item }) => void = () => undefined;
    const fetch = vi
      .fn<() => Promise<{ data: Item }>>()
      .mockReturnValueOnce(new Promise((resolve) => (open = resolve)))
      .mockResolvedValueOnce({ data: { state: "archived" } });
    const store = createResourceStore(fetch);
    const loading = store.getState().load();
    await store.getState().write("archive", async () => null);
    open({ data: { state: "waiting" } });
    await loading;
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(store.getState().resource.data).toEqual({ state: "archived" });
  });

  it("does not write an answer into a store reset during the write", async () => {
    const { store, fetch } = itemStore();
    await store.getState().load();
    let answer: (value: { data: Item }) => void = () => undefined;
    const writing = store
      .getState()
      .write(
        "decide:a1:approve",
        () => new Promise((resolve) => (answer = resolve)),
      );
    store.getState().reset();
    answer({ data: { state: "approved" } });
    await writing;
    expect(store.getState().resource).toMatchObject({
      status: "idle",
      data: null,
    });
    expect(fetch).toHaveBeenCalledOnce();
  });
});
// Tests the store helper's writes: idempotency keys per intent and on retry, If-Match, repeated writes, 412 and refresh.
