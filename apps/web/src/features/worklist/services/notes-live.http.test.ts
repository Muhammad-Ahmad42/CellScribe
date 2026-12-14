import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { factsService } from "./facts-service.http";
import { notesService } from "./notes-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f11";
const BASE = `/v1/workspaces/${WS}`;

describe("the live notes and facts (E6, D4, O5)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("edits a note with If-Match on PATCH /notes/{id}", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: 1 } }));
    await expect(
      notesService.updateNote(
        WS,
        ID,
        { text: "New text" },
        { idempotencyKey: "k", ifMatch: '"3"' },
      ),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.method).toBe("patch");
    expect(adapter.requests[0]?.url).toBe(`${BASE}/notes/${ID}`);
    expect(adapter.requests[0]?.headers.get("If-Match")).toBe('"3"');
  });

  it("lists a run's notes with run_id, state and limit", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(
      notesService.listNotes(WS, { runId: ID, state: "waiting", limit: 25 }),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/notes`);
    expect(adapter.requests[0]?.params).toEqual({
      run_id: ID,
      state: "waiting",
      limit: "25",
    });
  });

  it("posts a decision with its key and no If-Match", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await expect(
      notesService.decide(WS, ID, { decision: "approved" } as never, {
        idempotencyKey: "k",
        ifMatch: '"3"',
      }),
    ).rejects.toMatchObject({ kind: "defect" });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/approvals/${ID}/decision`);
    expect(adapter.requests[0]?.headers.get("Idempotency-Key")).toBe("k");
    expect(adapter.requests[0]?.headers.has("If-Match")).toBe(false);
  });

  it("reads a fact's rows by cursor and turns a 410 into a removed error", async () => {
    adapter = installFakeAdapter(() => ({
      status: 410,
      data: { removed_at: "2026-11-17T06:00:00Z" },
    }));
    await expect(factsService.listRows(WS, ID, "next")).rejects.toMatchObject({
      status: 410,
    });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/facts/${ID}/rows`);
    expect(adapter.requests[0]?.params).toEqual({
      limit: "25",
      cursor: "next",
    });
  });
});
// Tests the live notes and facts services with the fake adapter: paths, methods, query names and headers.
