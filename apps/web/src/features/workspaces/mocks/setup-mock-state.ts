import { type Scenario, scenarioFor, variantFor } from "@/lib/mock/controls";
import { mockCreatedMailbox } from "@/lib/session/mocks/mock-created";

import type { Setup } from "../schemas/setup-schema";
import { done, toDo } from "./setup-fixture-parts";
import {
  SETUP_FIXTURES,
  setupCompletePartial,
  setupHalfway,
  setupNew,
  setupPartial,
  setupRequiredDone,
} from "./setup.fixtures";
import { SETUP_SOURCE } from "./setup-problems";

type SetupPage = "checklist" | "complete";

const DEFAULTS: Record<SetupPage, Partial<Record<Scenario, Setup>>> = {
  checklist: {
    default: setupHalfway,
    empty: setupNew,
    partial: setupPartial,
  },
  complete: {
    default: setupRequiredDone,
    empty: setupHalfway,
    partial: setupCompletePartial,
  },
};

const held = new Map<string, Setup>();

function askingPage(): SetupPage {
  const path = typeof window === "undefined" ? "" : window.location.pathname;
  return path.endsWith("/setup/complete") ? "complete" : "checklist";
}

function baseFor(workspaceId: string): Setup {
  const named = SETUP_FIXTURES[variantFor(SETUP_SOURCE) ?? ""];
  if (named) return named;
  const scenario = scenarioFor(SETUP_SOURCE);
  const created = mockCreatedMailbox(workspaceId) !== null;
  if (created && scenario !== "partial") return setupNew;
  const defaults = DEFAULTS[askingPage()];
  return defaults[scenario] ?? defaults.default ?? setupHalfway;
}

function seeded(workspaceId: string): Setup {
  const base = baseFor(workspaceId);
  const all = base.progress.done === base.progress.total;
  const sites = all
    ? done("sites_and_cells", "2026-11-18T07:36:00Z")
    : toDo("sites_and_cells");
  const { mailbox } = base.running;
  const address = mockCreatedMailbox(workspaceId) ?? mailbox?.address;
  return {
    ...base,
    steps: [...base.steps, sites],
    running: {
      ...base.running,
      mailbox: mailbox && address ? { ...mailbox, address } : mailbox,
    },
  };
}

const keyOf = (workspaceId: string) =>
  [workspaceId, scenarioFor(SETUP_SOURCE), variantFor(SETUP_SOURCE) ?? ""].join(
    "|",
  );

export function storedSetup(workspaceId: string): Setup {
  const key = keyOf(workspaceId);
  const found = held.get(key) ?? seeded(workspaceId);
  held.set(key, found);
  return found;
}

export function keepSetup(workspaceId: string, setup: Setup): Setup {
  held.set(keyOf(workspaceId), setup);
  return setup;
}

export function resetSetupState(): void {
  held.clear();
}
// Mock only: each workspace's setup, seeded once from the variant, the scenario (each page's own, B5 §6, B7 §6) or a new workspace's.
