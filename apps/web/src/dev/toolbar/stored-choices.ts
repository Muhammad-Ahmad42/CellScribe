import { type Release, RELEASES } from "@/config/flags";
import { type Scenario, SCENARIOS } from "@/lib/mock/controls";

import { isRecord } from "./shape";

export interface StoredChoices {
  scenario?: Scenario;
  overrides?: Record<string, Scenario>;
  variants?: Record<string, string>;
  rolePreset?: string;
  workspaceId?: string | null;
  release?: Release;
  clock?: string | null;
  hidden?: boolean;
  open?: boolean;
}

const isScenario = (value: unknown): value is Scenario =>
  SCENARIOS.some((scenario) => scenario === value);
const isRelease = (value: unknown): value is Release =>
  RELEASES.some((release) => release === value);
const isText = (value: unknown): value is string => typeof value === "string";
const isTextOrNone = (value: unknown): value is string | null =>
  value === null || isText(value);
const isFlag = (value: unknown): value is boolean => typeof value === "boolean";

function mapOf<T>(value: unknown, keep: (item: unknown) => item is T) {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value);
  const kept = entries.filter((entry): entry is [string, T] => keep(entry[1]));
  return Object.fromEntries(kept);
}

function only<T>(value: unknown, keep: (item: unknown) => item is T) {
  return keep(value) ? value : undefined;
}

export function pickChoices(raw: unknown): StoredChoices {
  if (!isRecord(raw)) return {};
  const picked: StoredChoices = {
    scenario: only(raw.scenario, isScenario),
    overrides: mapOf(raw.overrides, isScenario),
    variants: mapOf(raw.variants, isText),
    rolePreset: only(raw.rolePreset, isText),
    workspaceId: only(raw.workspaceId, isTextOrNone),
    release: only(raw.release, isRelease),
    clock: only(raw.clock, isTextOrNone),
    hidden: only(raw.hidden, isFlag),
    open: only(raw.open, isFlag),
  };
  const kept: StoredChoices = {};
  for (const [key, value] of Object.entries(picked)) {
    if (value !== undefined) Reflect.set(kept, key, value);
  }
  return kept;
}
// The toolbar's stored choices, read field by field from plain JSON: a known value is kept, anything else is left out.
