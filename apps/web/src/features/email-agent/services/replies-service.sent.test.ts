import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { zonedDay } from "@/lib/format";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { countCsvRows } from "../lib/csv-rows";
import { guardedCell, sentRepliesCsv } from "../mocks/sent-replies-csv";
import { sentRepliesFixtures } from "../mocks/sent-replies.fixtures";
import { repliesService as mock } from "./replies-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

describe("F6 · sent replies service (mock)", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp" });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-18T05:40:00Z"));
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("F6 pages through replies with the cursor", async () => {
    const first = await mock.listReplies(WS, {});
    expect(first.data).toHaveLength(50);
    expect(first.next_cursor).toBe("50");
    const second = await mock.listReplies(WS, { cursor: "50" });
    expect(second.data).toHaveLength(10);
    expect(second.next_cursor).toBeNull();
    const times = [...first.data, ...second.data].map((r) => r.sent_at);
    expect(times).toEqual([...times].sort().reverse());
  });

  it("F6 filters by release, kind and day", async () => {
    const own = await mock.listReplies(WS, { release: "on_its_own" });
    expect(own.data.every((r) => r.release === "on_its_own")).toBe(true);
    const after = await mock.listReplies(WS, { release: "after_approval" });
    expect(after.data.every((r) => r.approver !== null)).toBe(true);
    const kind = await mock.listReplies(WS, { kind: ["complaint_reply"] });
    expect(kind.data.every((r) => r.kind === "complaint_reply")).toBe(true);
    const day = await mock.listReplies(WS, { day: "2026-11-18" });
    expect(day.data.length).toBeGreaterThan(0);
    expect(
      day.data.every(
        (r) => zonedDay(r.sent_at, "Asia/Riyadh") === "2026-11-18",
      ),
    ).toBe(true);
  });

  it("F6 exports every match, not only the pages loaded", async () => {
    const file = await mock.exportReplies(WS, { release: "on_its_own" });
    const own = await mock.listReplies(WS, {
      release: "on_its_own",
      limit: 200,
    });
    expect(file.rows).toBe(own.data.length);
    expect(file.name).toBe("sent-replies-2026-11-18.csv");
    expect(file.blob.type).toBe("text/csv");
  });

  it("F6 neutralises formulas in the export", () => {
    const [row] = sentRepliesFixtures.list;
    const csv = sentRepliesCsv([
      { ...row!, subject: "=SUM(A1)", thread_subject: "@home", approver: null },
    ]);
    const [header, line] = csv.split("\n");
    expect(header).toBe("Subject,Kind,To,Released,Approved by,Sent,Thread");
    expect(line).toMatch(/^'=SUM\(A1\),/);
    expect(line).toMatch(/,'@home$/);
    expect(countCsvRows(csv)).toBe(1);
  });

  it("F6 guards cells that start with a tab or a return and quotes a return", () => {
    expect(guardedCell("\t=1")).toBe("'\t=1");
    expect(guardedCell("\rx")).toBe(`"'\rx"`);
    expect(guardedCell("a\rb")).toBe('"a\rb"');
    expect(guardedCell("plain")).toBe("plain");
  });
});
// Unit tests of F6's mock reads (F6 AC2, AC6, AC7): paging, filters, the export's rows and the formula guard in its CSV.
