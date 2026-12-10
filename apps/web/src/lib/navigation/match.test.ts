import { describe, expect, it } from "vitest";

import { NAV_ENTRY_LIST } from "@/config/navigation";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import { accessFor } from "./access";
import { hrefFor, tryHrefFor } from "./href";
import { currentArea, entryForPath, matchPath } from "./match";
import { inNorth, NORTH, preset } from "./mocks/nav-test-kit";

const sample = (name: string) => `${name}-1`;

function filled(path: string): string {
  return path.replace(/\[([a-zA-Z]+)\]/g, (_, name: string) => sample(name));
}

describe("C1 links and paths (06 §3.2)", () => {
  it("builds an address from an entry and its params, encoded, with an optional query", () => {
    expect(hrefFor("home.overview", { workspaceId: "ws" })).toBe("/w/ws");
    expect(
      hrefFor("analyses.results", { workspaceId: "ws", runId: "run 1" }),
    ).toBe("/w/ws/analyses/run%201");
    expect(
      hrefFor(
        "onboarding.organisation",
        { organisationId: "o" },
        {
          from: "settings",
        },
      ),
    ).toBe("/org/o/setup/organisation?from=settings");
  });

  it("refuses to build an address with a param missing", () => {
    expect(tryHrefFor("analyses.results", { workspaceId: "ws" })).toBeNull();
    expect(() => hrefFor("analyses.results", { workspaceId: "ws" })).toThrow(
      "runId",
    );
  });

  it("finds every one of the 74 entries back from its own address", () => {
    for (const entry of NAV_ENTRY_LIST) {
      expect(entryForPath(filled(entry.path))?.id, entry.path).toBe(entry.id);
    }
  });

  it("prefers a static segment over a param, as Next.js does", () => {
    const at = (rest: string) => entryForPath(`/w/ws/analyses${rest}`)?.id;
    expect(at("/new")).toBe("analyses.start");
    expect(at("/uploads")).toBe("analyses.uploads");
    expect(at("/run-1")).toBe("analyses.results");
    expect(at("/loads/progress")).toBe("analyses.dataHealth");
    expect(at("/run-1/progress")).toBe("analyses.progress");
  });

  it("reads the params, ignores the query, the fragment and a trailing slash, and finds nothing for an unknown address", () => {
    const found = matchPath("/w/ws/issues/NR_0412_2/?figure=f1#top");
    expect(found?.entry.id).toBe("worklist.issue");
    expect(found?.params).toEqual({ workspaceId: "ws", issueId: "NR_0412_2" });
    expect(entryForPath("/w/ws/unknown")).toBeNull();
    expect(entryForPath("/")).toBeNull();
  });
});

describe("C1 marks the current area (C1 AC6)", () => {
  const manager = inNorth(meFixtures.managerV1);
  const base = `/w/${NORTH.id}`;

  it("marks Analyses on D4 and E6, and Email agent on F5", () => {
    expect(currentArea(`${base}/issues/i-1`, manager)).toBe("analyses");
    expect(currentArea(`${base}/analyses/r-1`, manager)).toBe("analyses");
    expect(currentArea(`${base}/email-agent/replies/r-1`, manager)).toBe(
      "emailAgent",
    );
    expect(currentArea(`${base}/settings/general`)).toBe("settings");
  });

  it("marks nothing on A8, A9 or an address with no entry", () => {
    const fieldEngineer = inNorth(preset("field_engineer"));
    expect(currentArea(`${base}/approvals`, fieldEngineer)).toBeNull();
    const mvp = inNorth(meFixtures.mvpRelease);
    expect(currentArea(`${base}/issues`, mvp)).toBeNull();
    expect(currentArea(`${base}/unknown`, manager)).toBeNull();
    const stranger = accessFor(meFixtures.managerV1, { workspaceId: "ws-x" });
    expect(currentArea("/w/ws-x/approvals", stranger)).toBeNull();
  });
});
// Tests C1's links and paths: hrefFor, every entry found from its address, static-over-param matching and the current area.
