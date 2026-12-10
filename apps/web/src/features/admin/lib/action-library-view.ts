import type { LibraryAction } from "../schemas/library-action-schema";
import type { ActionLibrary } from "../store/action-library-store";

export interface CauseCardView {
  key: string;
  family: string | null;
  cause: string | null;
  code: string | null;
  actions: LibraryAction[];
}

export interface FamilyCount {
  code: string;
  name: string;
  count: number;
}

export interface CauseOption {
  value: string;
  family: string;
  cause: string;
}

export const ORPHAN_KEY = "orphaned";

const byCause = (actions: LibraryAction[], code: string) =>
  actions.filter((action) => action.cause_code === code);

export function causeOptions(library: ActionLibrary): CauseOption[] {
  return library.families.flatMap((family) =>
    family.causes.map((cause) => ({
      value: cause.code,
      family: family.name,
      cause: cause.name,
    })),
  );
}

export function familyCounts(library: ActionLibrary): FamilyCount[] {
  return library.families.map((family) => ({
    code: family.code,
    name: family.name,
    count: family.causes.reduce(
      (sum, cause) => sum + byCause(library.actions, cause.code).length,
      0,
    ),
  }));
}

export function causeCards(
  library: ActionLibrary,
  family: string | null,
): CauseCardView[] {
  const shown = library.families.filter(
    (each) => family === null || each.code === family,
  );
  const cards = shown.flatMap((each) =>
    each.causes.map((cause) => ({
      key: cause.code,
      family: each.name,
      cause: cause.name,
      code: cause.code,
      actions: byCause(library.actions, cause.code),
    })),
  );
  if (family !== null) return cards;
  const listed = new Set(causeOptions(library).map((option) => option.value));
  const orphans = library.actions.filter(
    (action) => !listed.has(action.cause_code),
  );
  if (orphans.length === 0) return cards;
  const last = { key: ORPHAN_KEY, family: null, cause: null, code: null };
  return [...cards, { ...last, actions: orphans }];
}

export const knownFamily = (library: ActionLibrary, family: string | null) =>
  library.families.some((each) => each.code === family) ? family : null;
// J13's view of its store (J13 §4, §6): cards by cause in the list's order, orphans last, the chips' counts and the causes.
