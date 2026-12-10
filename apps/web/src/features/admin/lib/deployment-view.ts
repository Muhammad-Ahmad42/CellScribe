import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { DeploymentWords } from "./deployment-words";
import type { Deployment } from "../schemas/deployment-schema";

export type VersionRow = {
  version: string;
  installed: boolean;
  released: string | null;
};

export function versionRows(
  deployment: Deployment,
  day: (instant: string) => string,
): VersionRow[] {
  const installed = {
    version: deployment.version,
    installed: true,
    released: null,
  };
  const waiting = deployment.updates.map((update) => ({
    version: update.version,
    installed: false,
    released: day(update.released_at),
  }));
  return [installed, ...waiting];
}

export function checkedParts(checkedAt: string, zone: string) {
  return {
    date: formatInstantDay(checkedAt, zone),
    time: formatClock(checkedAt, zone),
    zone,
  };
}

export function checkedLine(
  words: DeploymentWords["versions"],
  deployment: Deployment,
  zone: string,
): string {
  if (deployment.checked_at === null) return words.notUsed;
  return fillTemplate(words.checked, checkedParts(deployment.checked_at, zone));
}
// J17's view helpers (J17 §6): the version rows with the installed one first, and the update-check line in the last workspace's zone.
