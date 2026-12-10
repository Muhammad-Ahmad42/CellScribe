import { hrefFor } from "@/lib/navigation";

import type { LoadHealth } from "../schemas/load-health-schema";
import { isFailing } from "./load-health-view";
import type { LoadHealthWords } from "./load-health-words";

export type PrimaryKind = "continue" | "progress" | "results" | "startNew";

export type Primary = {
  kind: PrimaryKind;
  label: string;
  reason: string | null;
  allowed: boolean;
};

type Choice = { from: string | null; excluded: number };

const WALKING = ["queued", "running", "stopping"];

export function primaryKind(load: LoadHealth, choice: Choice): PrimaryKind {
  const state = load.run?.state;
  if (choice.from === "new-analysis" || !state) return "continue";
  if (WALKING.includes(state)) return "progress";
  if (state === "done") return choice.excluded > 0 ? "startNew" : "results";
  return "continue";
}

function blocked(load: LoadHealth, words: LoadHealthWords): string | null {
  if (load.state === "checking") return words.primary.checking;
  return isFailing(load) ? words.primary.failed : null;
}

export function primaryOf(
  load: LoadHealth,
  choice: Choice,
  words: LoadHealthWords,
): Primary {
  const kind = primaryKind(load, choice);
  const label = words.primary[kind];
  if (kind === "progress" || kind === "results") {
    return { kind, label, reason: null, allowed: true };
  }
  const denied = !load.allowed_actions.includes("start");
  const withheld = load.withheld_actions.find(
    (each) => each.action === "start",
  );
  const reason = blocked(load, words) ?? (denied ? withheld?.reason : null);
  return { kind, label, reason: reason ?? null, allowed: !reason && !denied };
}
type Leading = {
  kind: PrimaryKind;
  from: string | null;
  excluded: readonly number[];
};

export function primaryHref(
  workspaceId: string,
  load: LoadHealth,
  choice: Leading,
): string | null {
  const runId = load.run?.id;
  if (choice.kind === "progress" && runId) {
    return hrefFor("analyses.progress", { workspaceId, runId });
  }
  if (choice.kind === "results" && runId) {
    return hrefFor("analyses.results", { workspaceId, runId });
  }
  const toStart = choice.kind === "startNew" || choice.from === "new-analysis";
  if (!toStart) return null;
  const search: Record<string, string> = {
    first_day: load.period.first_day,
    last_day: load.period.last_day,
  };
  if (choice.excluded.length) search.exclude = choice.excluded.join(",");
  return hrefFor("analyses.start", { workspaceId }, search);
}
// E4's primary action (E4 §7): which of the four the days' run picks, why it is disabled, and where it leads.
