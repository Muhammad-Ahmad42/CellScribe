import { browserZone, fillTemplate } from "@/lib/format";

import {
  EMPTY_WORKSPACE,
  type WorkspaceField,
  type WorkspaceProblem,
  type WorkspaceValues,
} from "../schemas/create-workspace-schema";
import type { Organisation } from "../schemas/organisation-schema";
import type { WorkspaceFormWords } from "./workspace-form-words";

export const WORKSPACE_FIELDS: readonly WorkspaceField[] = [
  "name",
  "operatorName",
  "region",
  "timeZone",
  "mailboxLocalPart",
];

export function defaultsOf(organisation: Organisation): WorkspaceValues {
  return {
    ...EMPTY_WORKSPACE,
    operatorName: organisation.kind === "operator" ? organisation.name : "",
    timeZone: browserZone(),
  };
}

export function typedIn(
  values: WorkspaceValues,
  baseline: WorkspaceValues,
): Partial<WorkspaceValues> {
  const typed = WORKSPACE_FIELDS.filter(
    (field) => values[field].trim() !== baseline[field].trim(),
  );
  return Object.fromEntries(typed.map((field) => [field, values[field]]));
}

export function mailboxHelp(
  localPart: string,
  domain: string,
  words: WorkspaceFormWords,
): string {
  const typed = localPart.trim().toLowerCase();
  if (!typed) return fillTemplate(words.mailboxEmpty, { domain });
  return fillTemplate(words.mailboxHelp, { localPart: typed, domain });
}

export function messageFor(
  field: WorkspaceField,
  message: string | undefined,
  words: WorkspaceFormWords,
): string | undefined {
  if (!message) return undefined;
  const problem = message as WorkspaceProblem;
  const names: Record<
    WorkspaceField,
    Partial<Record<WorkspaceProblem, string>>
  > = {
    name: { missing: words.nameMissing, length: words.nameLength },
    operatorName: {
      missing: words.operatorMissing,
      length: words.operatorLength,
    },
    region: { missing: words.regionMissing, length: words.regionLength },
    timeZone: { missing: words.timeZoneMissing },
    mailboxLocalPart: {
      missing: words.mailboxMissing,
      pattern: words.mailboxPattern,
    },
  };
  return names[field][problem] ?? message;
}
// B3's form helpers (B3 §6, §8): the defaults of P52, whether two sets differ, the address preview and a field's message in words.
