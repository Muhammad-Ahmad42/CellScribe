import { afterEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors/as-app-error";
import { clearReportedErrors, reportedErrors } from "@/lib/errors/report-error";
import { createResourceStore } from "@/lib/store/create-resource-store";
import type { FetchContext } from "@/lib/store/resource-runner";
import type { Fetched } from "@/lib/store/resource-transitions";

interface Count {
  count: number;
}

type CountFetch = (context: FetchContext) => Promise<Fetched<Count>>;

function gate() {
  let open: (value: Fetched<Count>) => void = () => undefined;
  const promise = new Promise<Fetched<Count>>((resolve) => (open = resolve));
  return { promise, open };
}

afterEach(() => clearReportedErrors());

describe("a refresh asked during a running request (06 §6.4, §6.5)", () => {
  it("fetches once more after it settles, so the newer answer wins", async () => {
    const first = gate();
    const fetch = vi
      .fn<CountFetch>()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({ data: { count: 4 } });
    const store = createResourceStore(fetch);
    const loading = store.getState().load();
    const refreshing = store.getState().refresh();
    first.open({ data: { count: 3 } });
    await Promise.all([loading, refreshing]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(store.getState().resource.data).toEqual({ count: 4 });
  });

  it("folds repeated asks into one extra fetch", async () => {
    const first = gate();
    const fetch = vi
      .fn<CountFetch>()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValue({ data: { count: 5 } });
    const store = createResourceStore(fetch);
    void store.getState().load();
    void store.getState().refresh();
    void store.getState().refresh();
    const last = store.getState().refresh();
    first.open({ data: { count: 3 } });
    await last;
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("drops the extra fetch when the store is reset meanwhile", async () => {
    const first = gate();
    const fetch = vi.fn<CountFetch>().mockReturnValueOnce(first.promise);
    const store = createResourceStore(fetch);
    const loading = store.getState().load();
    void store.getState().refresh();
    store.getState().reset();
    first.open({ data: { count: 3 } });
    await loading;
    expect(fetch).toHaveBeenCalledOnce();
    expect(store.getState().resource.status).toBe("idle");
  });
});

describe("failed loads and the error report (06 §14)", () => {
  it("reports a thrown value that is not an AppError, once", async () => {
    const store = createResourceStore<Count>(() =>
      Promise.reject(new Error("boom")),
    );
    await store.getState().load();
    await store.getState().refresh();
    expect(store.getState().resource.error).toMatchObject({ kind: "defect" });
    expect(reportedErrors().map((entry) => entry.key)).toEqual(["boom"]);
  });

  it("reports a defect AppError and leaves an unavailable one alone", async () => {
    const defect = appError("defect", { status: 428, traceId: "t-428" });
    const fetch = vi
      .fn<CountFetch>()
      .mockRejectedValueOnce(
        appError("unavailable", { status: 503, traceId: "t-503" }),
      )
      .mockRejectedValueOnce(defect);
    const store = createResourceStore(fetch);
    await store.getState().load();
    await store.getState().load();
    expect(reportedErrors().map((entry) => entry.traceId)).toEqual(["t-428"]);
  });
});
// Tests a refresh asked mid-request, folded into one extra fetch and dropped on reset, and the report of failed loads.
