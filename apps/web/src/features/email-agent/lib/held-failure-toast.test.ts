import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";

import { heldFailure } from "./held-failure-toast";
import { quarantineWords } from "./quarantine-words";

const raw: unknown = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/email-agent.json"), "utf8"),
);
const words = quarantineWords({ "email-agent": raw }).toasts;

const conflict = (type: string) =>
  appError("conflict", { status: 409, type, title: "Conflict" });

describe("F7 · the toast of a failed write", () => {
  it("F7 says a release of an email never scanned is refused, and reads the list again", () => {
    const error = conflict("/problems/quarantine-not-scanned");
    const failure = heldFailure(words, "release", error, vi.fn());
    expect(failure).toEqual({
      toast: { tone: "alert", message: words.notScanned },
      reread: true,
      session: false,
    });
    expect(words.notScanned).toBe(
      "CellScribe doesn't release an email that wasn't scanned for viruses. Delete it and ask the sender to send it again.",
    );
  });

  it("F7 keeps the infected refusal and the already handled status as they were", () => {
    const infected = conflict("/problems/quarantine-infected");
    expect(heldFailure(words, "release", infected, vi.fn()).toast).toEqual({
      tone: "alert",
      message: words.infected,
    });
    const handled = conflict("/problems/quarantine-already-handled");
    expect(heldFailure(words, "delete", handled, vi.fn()).toast).toEqual({
      tone: "status",
      message: words.handled,
    });
  });
});

// Unit tests of F7's failed-write toast: the refusal of an email never scanned beside the infected and already handled ones.
