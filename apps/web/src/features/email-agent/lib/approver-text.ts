import { displayName, fillTemplate } from "@/lib/format";

import type { ApproverCandidate } from "../schemas/approvers-schema";
import type { AgentSettingsWords } from "./agent-settings-words";

type Words = AgentSettingsWords["approvers"];

export interface Named {
  id: string;
  name: string;
}

export function optionsOf(
  words: Words,
  candidates: readonly ApproverCandidate[],
  named: readonly Named[],
) {
  const listed = candidates.map((each) => ({
    value: each.user_id,
    label: fillTemplate(words.option, {
      name: displayName(each.name),
      role: each.role_label,
    }),
  }));
  const extra = named
    .filter(({ id }) => !candidates.some((each) => each.user_id === id))
    .map(({ id, name }) => ({ value: id, label: displayName(name) }));
  return [...listed, ...extra];
}

export function nameOf(
  words: Words,
  userId: string,
  candidates: readonly ApproverCandidate[],
  named: readonly Named[],
): string {
  const found =
    candidates.find((each) => each.user_id === userId)?.name ??
    named.find((each) => each.id === userId)?.name;
  return found ? displayName(found) : words.someone;
}

export function rowErrorText(
  words: Words,
  code: string | undefined,
  name: string,
): string | undefined {
  if (!code) return undefined;
  if (code === "personMissing") return words.personMissing;
  if (code.startsWith("personTwice")) {
    return fillTemplate(words.personTwice, { name });
  }
  return fillTemplate(words.notAllowed, { name });
}
// J10's approver words (J10 §6): the options "Omer Farooq · Reviewer", a person's name for a label, and each row's error line.
