import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chase } from "../hooks/use-chased-progress";
import type { UploadRow } from "../store/upload-rows";
import { UploadCounter } from "./upload-counter";
import { UploadCourt } from "./upload-court";
import { ballPhase } from "../lib/shot-fate";

const words = { counter: "Uploaded {count}", plusOne: "+1" };
const box = { width: 600, height: 300, rtl: false };

const row = (key: string, state: UploadRow["state"]): UploadRow => ({
  key,
  idempotencyKey: key,
  name: `${key}.csv`,
  sizeBytes: 1,
  sent: true,
  replaces: null,
  state,
});

const shots = (keys: string[]) => ({
  xs: Object.fromEntries(keys.map((key) => [key, 100])),
  ghosts: [],
  scored: [],
  expect: vi.fn(),
  land: vi.fn(),
  clearGhost: vi.fn(),
  clearScore: vi.fn(),
});

const reduced = vi.hoisted(() => ({ value: false }));
vi.mock("motion/react", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useReducedMotion: () => reduced.value,
}));

function court(rows: UploadRow[]) {
  return (
    <UploadCourt
      rows={rows}
      box={box}
      boxRef={{ current: null }}
      aim={null}
      shots={shots(rows.map((each) => each.key))}
      words={words}
    />
  );
}

describe("E3 upload court", () => {
  beforeEach(() => {
    reduced.value = false;
  });
  afterEach(() => vi.restoreAllMocks());

  it("E3 shows a ball for each sendable row", () => {
    const rows = [
      row("a", { kind: "ready", queued: true }),
      row("b", { kind: "uploading", percent: 40 }),
    ];
    const { container } = render(court(rows));
    expect(container.querySelectorAll("text")).toHaveLength(2);
  });

  it("E3 shows no balls under reduced motion, only the counter", () => {
    reduced.value = true;
    const rows = [row("a", { kind: "uploading", percent: 40 })];
    const { container } = render(court(rows));
    expect(container.querySelectorAll("text")).toHaveLength(0);
    expect(screen.getByText("Uploaded 0")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("E3 counts received rows of any file state", () => {
    const received = (key: string, state: "loaded" | "failed") =>
      row(key, {
        kind: "received",
        file: { state } as Extract<
          UploadRow["state"],
          { kind: "received" }
        >["file"],
      });
    render(court([received("a", "loaded"), received("b", "failed")]));
    expect(screen.getByText("Uploaded 2")).toBeInTheDocument();
  });

  it("E3 gives a duplicate the bounce and a broken file the fall", () => {
    const existing = {} as Extract<
      UploadRow["state"],
      { kind: "duplicate" }
    >["existing"];
    expect(ballPhase({ kind: "duplicate", existing })).toBe("bounce");
    expect(ballPhase({ kind: "broken", cause: "network" })).toBe("fall");
  });

  it("E3 never lets the shown progress pass its target while rising", () => {
    expect(chase(0.8, 0.5, true)).toBe(0.5);
    expect(chase(0.3, 0.5, true)).toBe(0.3);
    expect(chase(0.3, 0, false)).toBe(0.3);
  });

  it("E3 writes the counter from its template", () => {
    render(<UploadCounter count={3} template="Uploaded {count}" />);
    expect(screen.getByText("Uploaded 3")).toBeInTheDocument();
  });
});
// Tests of E3's court: a ball per sendable row, none under reduced motion, the counter, the phases and the chase.
