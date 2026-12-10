import { now } from "@/lib/clock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type {
  Source,
  SourcePage,
  SourceUpdate,
} from "../schemas/data-sources-schema";
import {
  asCaller,
  failSources,
  mayManage,
  SOURCES_SOURCE,
} from "./data-sources-access";
import {
  DATA_SOURCES_PAGES,
  DATA_SOURCES_WRITE_FAILURES,
  SOURCES_TEST_RUNNING,
} from "./data-sources-variants";
import { runningTest, sourcesFixtures } from "./data-sources.fixtures";

const stored = new Map<string, SourcePage>();

export function resetMockSources() {
  stored.clear();
}

const keyOf = (workspaceId: string) =>
  `${workspaceId}|${scenarioFor(SOURCES_SOURCE)}|${variantFor(SOURCES_SOURCE) ?? ""}`;

function fixtureFor(): SourcePage {
  const scenario = scenarioFor(SOURCES_SOURCE);
  if (scenario === "empty") return sourcesFixtures.waitingForFirstFile;
  if (scenario === "partial") return sourcesFixtures.partial;
  if (scenario === "stale") return sourcesFixtures.late;
  const variant = variantFor(SOURCES_SOURCE);
  if (variant === SOURCES_TEST_RUNNING) {
    const [mailbox, ...rest] = sourcesFixtures.receiving.data;
    if (!mailbox) return sourcesFixtures.receiving;
    const test = runningTest("checking_columns");
    return {
      ...sourcesFixtures.receiving,
      data: [{ ...mailbox, last_test: test }, ...rest],
    };
  }
  const named = Object.entries(DATA_SOURCES_PAGES).find(
    ([key]) => key === variant,
  );
  return named ? sourcesFixtures[named[1]] : sourcesFixtures.receiving;
}

function heldPage(workspaceId: string): SourcePage {
  return structuredClone(stored.get(keyOf(workspaceId)) ?? fixtureFor());
}

export function mockSourcePage(workspaceId: string): SourcePage {
  return asCaller(workspaceId, heldPage(workspaceId));
}

export function storeSource(workspaceId: string, next: Source) {
  const page = heldPage(workspaceId);
  const data = page.data.map((each) => (each.id === next.id ? next : each));
  stored.set(keyOf(workspaceId), { ...page, data });
}

export function heldSource(workspaceId: string, sourceId: string): Source {
  const found = heldPage(workspaceId).data.find(({ id }) => id === sourceId);
  if (!found) return failSources("unavailable");
  return found;
}

export function checkWrite(workspaceId: string) {
  if (!mayManage(workspaceId)) failSources("forbidden");
  const variant = variantFor(SOURCES_SOURCE);
  const found = Object.entries(DATA_SOURCES_WRITE_FAILURES).find(
    ([key]) => key === variant,
  );
  if (found) failSources(found[1]);
}

function paused(source: Source, workspaceId: string, on: boolean): Source {
  const member = mockMember(workspaceId);
  const by = member ? { id: member.userId, name: member.userName } : null;
  const actions = source.allowed_actions.filter(
    (a) => a !== "pause" && a !== "resume",
  );
  return {
    ...source,
    state: on ? "paused" : "receiving",
    paused_at: on ? new Date(now()).toISOString() : null,
    paused_by: on ? by : null,
    allowed_actions: [...actions, on ? "resume" : "pause"],
  };
}

export function updateMockSource(
  workspaceId: string,
  sourceId: string,
  body: SourceUpdate,
  ifMatch: string | null,
): Source {
  checkWrite(workspaceId);
  const source = heldSource(workspaceId, sourceId);
  if (ifMatch !== `"${source.version}"`) failSources("contentChanged");
  let next = { ...source, version: source.version + 1 };
  if (body.paused !== undefined) next = paused(next, workspaceId, body.paused);
  if (body.usual_arrival !== undefined) next.usual_arrival = body.usual_arrival;
  storeSource(workspaceId, next);
  return structuredClone(next);
}
// Mock only: J7's sources per workspace and variant, the fixture until a write, and a pause or arrival change checked by If-Match.
