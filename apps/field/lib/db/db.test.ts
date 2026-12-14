import { memoryAdapter } from "./memory-adapter";
import { removeSession, repositoriesOn } from "./repositories";
import { MIGRATIONS } from "./schema";
import { migrate, sqliteAdapter, type SqlRunner } from "./sqlite-adapter";
import { uuid7 } from "./uuid7";

const session = (id: string, visit_id: string) => ({
  id,
  visit_id,
  state: "recording",
  started_at: "2026-11-18T05:00:00Z",
  stopped_at: null,
  synced_at: null,
  data: { id },
});

function fakeRunner() {
  const calls: { sql: string; params: unknown }[] = [];
  const runner = {
    execAsync: jest.fn(async (sql: string) => {
      calls.push({ sql, params: null });
    }),
    runAsync: jest.fn(async (sql: string, params: unknown) => {
      calls.push({ sql, params });
      return { lastInsertRowId: 1, changes: 1 };
    }),
    getAllAsync: jest.fn(async () => [{ body: JSON.stringify({ id: "a" }) }]),
    getFirstAsync: jest.fn(async () => ({ user_version: 0 })),
    closeAsync: jest.fn(async () => undefined),
  };
  return { calls, runner: runner as unknown as SqlRunner };
}

describe("lib/db (7.3)", () => {
  it("makes time-ordered UUIDv7 ids", () => {
    const first = uuid7(1_700_000_000_000);
    const second = uuid7(1_700_000_000_001);
    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(first < second).toBe(true);
  });

  it("keeps rows in the memory adapter by id and indexed column", async () => {
    const repos = repositoriesOn(memoryAdapter());
    await repos.sessions.put(session("s1", "v1"));
    await repos.sessions.put(session("s2", "v2"));
    await repos.sessions.put({ ...session("s1", "v1"), state: "saved" });
    expect((await repos.sessions.get("s1"))?.state).toBe("saved");
    expect(await repos.sessions.where("visit_id", "v2")).toHaveLength(1);
    expect(await repos.sessions.count("state", "saved")).toBe(1);
  });

  it("removes a session with its samples", async () => {
    const repos = repositoriesOn(memoryAdapter());
    await repos.sessions.put(session("s1", "v1"));
    await repos.samples.put({
      id: "x",
      session_id: "s1",
      taken_at: "t",
      data: null,
    });
    await removeSession(repos, "s1");
    expect(await repos.samples.all()).toEqual([]);
    expect(await repos.sessions.get("s1")).toBeNull();
  });

  it("runs every migration once and sets user_version", async () => {
    const { calls, runner } = fakeRunner();
    expect(await migrate(runner)).toBe(MIGRATIONS.length);
    expect(calls[0]?.sql).toContain("CREATE TABLE outbox");
    expect(calls[0]?.sql).toContain("PRAGMA user_version = 1");
  });

  it("upserts with bound values on SQLite", async () => {
    const { calls, runner } = fakeRunner();
    const repos = repositoriesOn(sqliteAdapter(runner));
    await repos.sessions.put(session("s1", "v1"));
    expect(calls[0]?.sql).toContain("ON CONFLICT(id) DO UPDATE");
    expect(calls[0]?.params).toEqual([
      "s1",
      "v1",
      "recording",
      JSON.stringify(session("s1", "v1")),
    ]);
    expect(await repos.sessions.all()).toEqual([{ id: "a" }]);
  });
});
// Tests the local store: UUIDv7 ids, the memory adapter, the cascade, the migrations and SQLite's bound upsert.
