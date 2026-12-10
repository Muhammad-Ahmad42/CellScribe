import { fillTemplate } from "@/lib/format";

import type { WorkspaceSwitcherWords } from "./switcher-words";
import type { WorkspaceChoice } from "./workspace-choices";

export function choiceName(
  choice: WorkspaceChoice,
  words: WorkspaceSwitcherWords,
  marksCurrent = false,
): string {
  if (choice.role === null) return choice.name;
  const template =
    marksCurrent && choice.current ? words.currentOption : words.optionName;
  return fillTemplate(template, { name: choice.name, role: choice.role });
}

export function roleDetail(
  choice: WorkspaceChoice,
  words: WorkspaceSwitcherWords,
): string | undefined {
  return choice.role === null
    ? undefined
    : fillTemplate(words.roleDetail, { role: choice.role });
}
// O1's words for one choice: its accessible name, with the current mark in the search form, and the " · role" detail.
