import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CAPABILITIES } from "./capabilities";
import { FLAG_NAMES, isFlagOnByDefault } from "./flags";
import {
  AREA_IDS,
  AREAS,
  isFramed,
  NAV_ENTRY_LIST,
  NAV_IDS,
  type NavEntry,
  RAIL_GROUPS,
  SETTINGS_ORDER,
} from "./navigation";

type Tree = { [key: string]: string | Tree };

const shell = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/shell.json"), "utf8"),
) as Tree;

function lookup(key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        typeof node === "object" && node !== null
          ? Reflect.get(node, part)
          : undefined,
      shell,
    );
}

const capabilitiesOf = (entry: NavEntry) =>
  entry.capability === undefined
    ? []
    : typeof entry.capability === "string"
      ? [entry.capability]
      : entry.capability.anyOf;

const PREFIX: Record<NavEntry["scope"], RegExp> = {
  workspace: /^\/w\/\[workspaceId\](\/|$)/,
  organisation: /^\/org\/\[organisationId\]\//,
  account: /^\/account\//,
  setup: /^\/(org\/\[organisationId\]\/setup|workspaces$)/,
  public: /^\/[a-z]/,
};

describe("C1 navigation config (06 §3.2, 06b)", () => {
  it("holds one entry per routed web screen of 06b, 74 in all, with unique paths", () => {
    expect(NAV_ENTRY_LIST).toHaveLength(74);
    const paths = NAV_ENTRY_LIST.map((entry) => entry.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(NAV_IDS).size).toBe(74);
  });

  it("names only capabilities and flags of the contract, and paths in kebab case under the entry's scope", () => {
    for (const entry of NAV_ENTRY_LIST) {
      for (const capability of capabilitiesOf(entry)) {
        expect(CAPABILITIES).toContain(capability);
      }
      if (entry.flag) expect(FLAG_NAMES).toContain(entry.flag);
      expect(entry.path).toMatch(PREFIX[entry.scope]);
      expect(entry.path).toMatch(/^(\/([a-z0-9-]+|\[[a-zA-Z]+\]))+$/);
    }
  });

  it("gives every entry, area and settings group a title in messages/en/shell.json", () => {
    for (const entry of NAV_ENTRY_LIST) {
      expect(typeof lookup(entry.title), entry.title).toBe("string");
    }
    for (const id of AREA_IDS) {
      expect(typeof lookup(AREAS[id].title), id).toBe("string");
    }
    for (const group of ["workspace", "organisation", "account"]) {
      expect(typeof lookup(`titles.settings.${group}`)).toBe("string");
    }
  });

  it("gives every frame entry, and only those, O4's help in messages/en/shell.json", () => {
    const framed = NAV_ENTRY_LIST.filter(isFramed);
    expect(framed).toHaveLength(63);
    for (const entry of framed) {
      expect(entry.help).toBe(`help.${entry.id}`);
      expect(typeof lookup(entry.help ?? ""), entry.id).toBe("string");
    }
    const frameless = NAV_ENTRY_LIST.filter((entry) => !isFramed(entry));
    expect(frameless.filter((entry) => entry.help)).toEqual([]);
  });

  it("keeps crumbs to entries that exist, and never a screen ID in an identifier", () => {
    for (const entry of NAV_ENTRY_LIST) {
      for (const crumb of entry.crumbs ?? []) expect(NAV_IDS).toContain(crumb);
      expect(entry.id).not.toMatch(/\b[A-KO]\d{1,2}\b/);
    }
  });

  it("opens every area from its own entries and puts each area on the rail once", () => {
    for (const id of AREA_IDS) {
      const railed = NAV_ENTRY_LIST.filter((entry) => entry.area === id);
      expect(railed.filter((entry) => entry.rail)).toHaveLength(1);
      for (const opened of AREAS[id].opens) {
        expect(railed.map((entry) => entry.id)).toContain(opened);
      }
    }
  });

  it("orders the settings menu workspace, organisation, then account (C1 §4.4)", () => {
    expect(SETTINGS_ORDER).toHaveLength(24);
    expect(SETTINGS_ORDER[0]).toBe("settings.general");
    expect(SETTINGS_ORDER.at(12)).toBe("settings.serviceHealth");
    expect(SETTINGS_ORDER.at(13)).toBe("onboarding.organisation");
    expect(SETTINGS_ORDER.slice(-2)).toEqual([
      "account.profile",
      "account.notifications",
    ]);
  });

  it("C1 hides rail items whose flag is off: the MVP rail is Home · Analyses, Approvals, Email agent, Reports · Settings", () => {
    const mvp = NAV_ENTRY_LIST.filter(
      (entry) =>
        entry.rail && (!entry.flag || isFlagOnByDefault(entry.flag, "mvp")),
    );
    const groups = RAIL_GROUPS.map((group) =>
      mvp
        .filter((entry) => entry.rail?.group === group)
        .toSorted((a, b) => (a.rail?.order ?? 0) - (b.rail?.order ?? 0))
        .map((entry) => entry.area),
    ).filter((areas) => areas.length);
    expect(groups).toEqual([
      ["home"],
      ["analyses", "approvals", "emailAgent", "reports"],
      ["settings"],
    ]);
  });

  it("puts Home, Approvals and Reports on the bottom bar, in that order", () => {
    const bar = NAV_ENTRY_LIST.filter((entry) => entry.bottomBar)
      .toSorted((a, b) => (a.bottomBar ?? 0) - (b.bottomBar ?? 0))
      .map((entry) => entry.area);
    expect(bar).toEqual(["home", "approvals", "reports"]);
  });
});
// Tests the navigation config: 74 well-formed entries, their words, crumbs, areas, the settings order and the MVP rail.
