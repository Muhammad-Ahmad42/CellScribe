import { describe, expect, it, vi } from "vitest";

import { appError, NETWORK_TITLE } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import { filesFixtures } from "../mocks/files.fixtures";
import type { FileStatus } from "../schemas/upload-schema";
import type { FilesService, UploadAnswer } from "../services/files-service";
import { createUploadsStore } from "./uploads-store";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const MB = 1000 * 1000;

type Sent = {
  name: string;
  key: string;
  resolve(answer: UploadAnswer): void;
  reject(error: unknown): void;
};

function fakeService() {
  const sent: Sent[] = [];
  const files = new Map<string, FileStatus>();
  const service: FilesService = {
    uploadFile: (_, file, options) =>
      new Promise<UploadAnswer>((resolve, reject) => {
        sent.push({
          name: file.name,
          key: options.idempotencyKey,
          resolve,
          reject,
        });
        options.signal?.addEventListener("abort", () =>
          reject(new Error("aborted")),
        );
      }),
    getFile: vi.fn(
      async (_, id: string) => files.get(id) ?? filesFixtures.accepted.file,
    ),
  };
  return { sent, files, service };
}

const fileOf = (name: string, megabytes = 1) => {
  const file = new File(["x"], name);
  Object.defineProperty(file, "size", { value: megabytes * MB });
  return file;
};

const accepted = (id: string, name: string): UploadAnswer => ({
  outcome: "accepted",
  file: { ...filesFixtures.accepted.file, id, name },
});

const settle = () => new Promise((done) => setTimeout(done, 0));

function setUp() {
  const fake = fakeService();
  const store = createUploadsStore(WS, fake.service);
  return { ...fake, store, state: () => store.getState() };
}

describe("the uploads store (E3, O11)", () => {
  it("E3 uploads ready files in order with their own idempotency keys", async () => {
    const { sent, state } = setUp();
    state().add([fileOf("a.csv"), fileOf("b.xlsx"), fileOf("c.csv")]);
    state().upload();
    expect(sent.map(({ name }) => name)).toEqual(["a.csv"]);
    sent[0]?.resolve(accepted("019a8c38-0000-7f76-8087-c1d2e3f4a5b1", "a.csv"));
    await settle();
    expect(sent.map(({ name }) => name)).toEqual(["a.csv", "b.xlsx"]);
    expect(new Set(sent.map(({ key }) => key)).size).toBe(2);
    expect(state().rows[0]?.state.kind).toBe("received");
    expect(state().notices.map(({ kind }) => kind)).toEqual([
      "started",
      "uploaded",
    ]);
  });

  it("E3 refuses a wrong type or an oversized file before sending", () => {
    const { sent, state } = setUp();
    state().add([fileOf("notes.txt"), fileOf("big.csv", 60)]);
    state().upload();
    expect(state().rows.map(({ state: row }) => row)).toEqual([
      { kind: "refused", reason: "wrong_type" },
      { kind: "refused", reason: "too_large" },
    ]);
    expect(sent).toHaveLength(0);
  });

  it("E3 keeps the first ten files and says why", () => {
    const { state } = setUp();
    const files = Array.from({ length: 11 }, (_, n) => fileOf(`f${n}.csv`));
    expect(state().add(files)).toEqual({ added: 10, overflow: 1 });
    expect(state().rows).toHaveLength(10);
  });

  it("E3 removes a file before it reaches CellScribe, and stops one in transit", async () => {
    const { sent, state } = setUp();
    state().add([fileOf("a.csv"), fileOf("b.csv"), fileOf("c.csv")]);
    state().remove(state().rows[2]?.key ?? "");
    state().upload();
    state().stop(state().rows[0]?.key ?? "");
    await settle();
    expect(state().rows.map(({ name }) => name)).toEqual(["b.csv"]);
    expect(sent.map(({ name }) => name)).toEqual(["a.csv", "b.csv"]);
    expect(state().notices.at(-1)?.kind).toBe("stopped");
  });

  it("O11 stops and retries a file, resending it with the same key", async () => {
    const { sent, state } = setUp();
    state().add([fileOf("a.csv")]);
    state().upload();
    sent[0]?.reject(
      appError("unavailable", { title: NETWORK_TITLE, cause: "network" }),
    );
    await settle();
    expect(state().rows[0]?.state).toEqual({
      kind: "broken",
      cause: "network",
    });
    state().retry(state().rows[0]?.key ?? "");
    expect(sent[1]?.key).toBe(sent[0]?.key);
  });

  it("E3 returns a rate-limited file to Ready and notes how long to wait", async () => {
    const { sent, state } = setUp();
    state().add([fileOf("a.csv"), fileOf("b.csv")]);
    state().upload();
    sent[0]?.reject(structuredClone(problemFixtures.rateLimited));
    await settle();
    expect(state().rows.map(({ state: row }) => row.kind)).toEqual([
      "ready",
      "ready",
    ]);
    expect(state().notices.at(-1)).toMatchObject({
      kind: "rateLimited",
      seconds: 30,
    });
    expect(sent).toHaveLength(1);
  });

  it("O11 closes without stopping the uploads, and the next upload opens it again", async () => {
    const { sent, state, files } = setUp();
    state().add([fileOf("a.csv")]);
    state().upload();
    state().close();
    expect(state().visible).toBe(false);
    const id = "019a8c38-0000-7f76-8087-c1d2e3f4a5b2";
    sent[0]?.resolve(accepted(id, "a.csv"));
    await settle();
    files.set(id, { ...filesFixtures.loaded, id, name: "a.csv" });
    await state().follow(id);
    expect(
      state()
        .notices.map(({ kind }) => kind)
        .slice(-2),
    ).toEqual(["finished", "allDone"]);
    state().add([fileOf("b.csv")]);
    state().upload();
    expect(state().visible).toBe(true);
  });

  it("O11 leaves when the last finished row is cleared", async () => {
    const { sent, state } = setUp();
    state().add([fileOf("KPI_NR_16Nov.xlsx")]);
    state().upload();
    sent[0]?.resolve({
      outcome: "duplicate",
      existing: filesFixtures.duplicate,
    });
    await settle();
    state().clearFinished();
    expect(state().rows).toHaveLength(0);
    expect(state().visible).toBe(false);
  });
});
// Tests the uploads store: order and keys, the browser's checks, ten at a time, remove, stop, retry, a rate limit, close and clear.
