import { fillTemplate } from "@/lib/format";

import type { CauseFeedbackWords } from "./cause-feedback-words";
import type { CauseFamilyPage, Issue, IssueCause } from "./worklist-types";

export type CauseChoice = { code: string; name: string; hint: string };

export type ListOption = { value: string; label: string };

type Own = CauseFeedbackWords;

export const causeTitle = (cause: IssueCause, own: Own) =>
  fillTemplate(own.causeName, { family: cause.family, name: cause.name });

export const confidenceText = (cause: IssueCause, own: Own) =>
  fillTemplate(own.confidence, {
    word: cause.confidence_word,
    pct: cause.confidence_pct,
  });

export function otherCauses(
  issue: Issue,
  cause: IssueCause,
  own: Own,
): CauseChoice[] {
  return issue.causes
    .filter((each) => each.code !== cause.code)
    .map((each) => ({
      code: each.code,
      name: causeTitle(each, own),
      hint: ` · ${each.confidence_word} · ${each.confidence_pct}%`,
    }));
}

export function listOptions(
  issue: Issue,
  page: CauseFamilyPage | null,
  own: Own,
): ListOption[] {
  const known = new Set(issue.causes.map((cause) => cause.code));
  return (page?.data ?? []).flatMap((family) =>
    family.causes
      .filter((cause) => !known.has(cause.code))
      .map((cause) => ({
        value: cause.code,
        label: fillTemplate(own.causeName, {
          family: family.name,
          name: cause.name,
        }),
      })),
  );
}
// O8's choices (O8 §4.2): the issue's other causes with their confidence, and the cause list's causes the issue does not hold.
