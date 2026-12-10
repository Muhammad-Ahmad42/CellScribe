import type { Capability } from "@/config/capabilities";
import {
  type EntryCapability,
  type NavId,
  navEntry,
} from "@/config/navigation";
import { tryHrefFor } from "@/lib/navigation/href";

const FALLBACKS: readonly NavId[] = ["field.visits"];

const partsOf = (rule: EntryCapability): readonly Capability[] =>
  typeof rule === "string" ? [rule] : rule.anyOf;

function opens(
  id: NavId,
  capabilities: readonly Capability[],
  flags: Readonly<Record<string, boolean>>,
) {
  const entry = navEntry(id);
  if (entry.flag && !flags[entry.flag]) return false;
  if (!entry.capability) return true;
  return partsOf(entry.capability).some((part) => capabilities.includes(part));
}

export function mockStartRoute(
  workspaceId: string,
  capabilities: readonly Capability[],
  flags: Readonly<Record<string, boolean>>,
): string {
  const home = `/w/${workspaceId}`;
  if (opens("home.overview", capabilities, flags)) return home;
  const fallback = FALLBACKS.find((id) => opens(id, capabilities, flags));
  return (fallback && tryHrefFor(fallback, { workspaceId })) || home;
}
// Mock only: a membership's start_route as the API works it out, Home when any part is open, else the first open fallback, else Home.
