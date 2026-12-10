import { actionHintParameterValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import type {
  ActionHintParameter,
  LibraryAction,
  LibraryActionCreate,
  LibraryActionUpdate,
} from "./library-action-schema";

export const TITLE_MIN = 3;
export const TITLE_MAX = 120;
export const OWNER_MIN = 2;
export const OWNER_MAX = 80;
export const REFERENCE_MAX = 80;
export const HINT_MAX = 200;
export const HINTS_MAX = 5;

export type LibraryActionRule =
  | "causeMissing"
  | "actionMissing"
  | "actionShort"
  | "actionLong"
  | "ownerMissing"
  | "ownerLong"
  | "referenceLong"
  | "hintMissing"
  | "hintLong"
  | "hintRepeated";

export interface HintValues {
  parameter: ActionHintParameter;
  text: string;
}

export interface LibraryActionValues {
  cause: string;
  title: string;
  owner: string;
  reference: string;
  hints: HintValues[];
}

type Problem = { path: (string | number)[]; rule: LibraryActionRule };

function titleRule(title: string): LibraryActionRule | null {
  if (!title) return "actionMissing";
  if (title.length < TITLE_MIN) return "actionShort";
  return title.length > TITLE_MAX ? "actionLong" : null;
}

function ownerRule(owner: string): LibraryActionRule | null {
  if (owner.length < OWNER_MIN) return "ownerMissing";
  return owner.length > OWNER_MAX ? "ownerLong" : null;
}

function hintProblems(hints: HintValues[]): Problem[] {
  const seen = new Set<string>();
  return hints.flatMap((hint, index) => {
    const found: Problem[] = [];
    const words = hint.text.trim();
    if (!words)
      found.push({ path: ["hints", index, "text"], rule: "hintMissing" });
    else if (words.length > HINT_MAX) {
      found.push({ path: ["hints", index, "text"], rule: "hintLong" });
    }
    if (seen.has(hint.parameter)) {
      found.push({ path: ["hints", index, "parameter"], rule: "hintRepeated" });
    }
    seen.add(hint.parameter);
    return found;
  });
}

export function libraryActionProblems(values: LibraryActionValues): Problem[] {
  const found: Problem[] = [];
  const add = (path: string, rule: LibraryActionRule | null) => {
    if (rule) found.push({ path: [path], rule });
  };
  add("cause", values.cause ? null : "causeMissing");
  add("title", titleRule(values.title.trim()));
  add("owner", ownerRule(values.owner.trim()));
  const longReference = values.reference.trim().length > REFERENCE_MAX;
  add("reference", longReference ? "referenceLong" : null);
  return [...found, ...hintProblems(values.hints)];
}

const hintSchema = z.object({
  parameter: z.enum(actionHintParameterValues),
  text: z.string(),
});

export const libraryActionValuesSchema = z
  .object({
    cause: z.string(),
    title: z.string(),
    owner: z.string(),
    reference: z.string(),
    hints: z.array(hintSchema),
  })
  .check(
    z.superRefine((values, context) => {
      for (const { path, rule } of libraryActionProblems(values)) {
        context.issues.push({ code: "custom", message: rule, path, input: "" });
      }
    }),
  );

export function valuesOf(action: LibraryAction): LibraryActionValues {
  return {
    cause: action.cause_code,
    title: action.title,
    owner: action.owner,
    reference: action.reference ?? "",
    hints: action.hints.map(({ parameter, text }) => ({ parameter, text })),
  };
}

export const blankValues = (cause = ""): LibraryActionValues => ({
  cause,
  title: "",
  owner: "",
  reference: "",
  hints: [],
});

export function toCreate(values: LibraryActionValues): LibraryActionCreate {
  const reference = values.reference.trim();
  return {
    cause_code: values.cause,
    title: values.title.trim(),
    owner: values.owner.trim(),
    reference: reference || null,
    hints: values.hints.map(({ parameter, text }) => ({
      parameter,
      text: text.trim(),
    })),
  };
}

export function toUpdate(
  values: LibraryActionValues,
  action: LibraryAction,
): LibraryActionUpdate {
  const next = toCreate(values);
  const changed: LibraryActionUpdate = {};
  if (next.cause_code !== action.cause_code)
    changed.cause_code = next.cause_code;
  if (next.title !== action.title) changed.title = next.title;
  if (next.owner !== action.owner) changed.owner = next.owner;
  if (next.reference !== action.reference) changed.reference = next.reference;
  if (JSON.stringify(next.hints) !== JSON.stringify(action.hints)) {
    changed.hints = next.hints;
  }
  return changed;
}
// J13's form (J13 §4.2, §8): its values, each rule as a key the words turn into copy, and the POST body or the changed fields.
