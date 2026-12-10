import { countText, fillWords } from "./format-figures";
import type {
  EpisodeTriage,
  IssueTriage,
  WorklistRow,
} from "./worklist-page-types";
import type { WorklistPageOwnWords } from "./worklist-page-words";
import type { SharedWords } from "./worklist-words";

type StatusWords = WorklistPageOwnWords["status"];

export function statusText(
  triage: IssueTriage | EpisodeTriage,
  me: string | null,
  words: StatusWords,
): string {
  if (triage.state === "watching") return words.watching;
  if (triage.state === "dismissed") return words.dismissed;
  if (triage.state === "new" || !triage.assignee) return words.new;
  if (triage.assignee.id === me) return words.assignedYou;
  return fillWords(words.assignedTo, { name: triage.assignee.name });
}

export function rowImpact(
  row: WorklistRow,
  shared: SharedWords,
): string | null {
  if (row.impact_count === null || !row.impact_unit) return null;
  return fillWords(shared.impact[row.impact_unit], {
    count: countText(row.impact_count),
  });
}

export const rowCell = (row: WorklistRow) =>
  row.kind === "issue" ? row.cell.name : row.name;

export function pluralOf(
  forms: { one: string; other: string },
  count: number,
  values: Record<string, string | number> = {},
) {
  return fillWords(count === 1 ? forms.one : forms.other, {
    ...values,
    count: countText(count),
  });
}
// D2's row words (D2 §4, §8): the Status word with "you" for the signed-in person, the impact with its unit, and plural forms.
