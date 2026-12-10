import { problemFixtures } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type {
  CauseFamilyPage,
  LibraryAction,
  LibraryActionCreate,
  LibraryActionList,
  LibraryActionUpdate,
} from "../schemas/library-action-schema";
import {
  canManageLibrary,
  forRole,
  withheldAdd,
} from "./action-library-mock-access";
import { actionLibraryCausesFixtures } from "./action-library-causes.fixtures";
import { actionLibraryProblems } from "./action-library-problems.fixtures";
import { actionLibraryFixtures } from "./action-library.fixtures";
import {
  ACTION_LIBRARY_NO_CAUSES,
  ACTION_LIBRARY_SHAPES,
  ACTION_LIBRARY_WRITE_FAILURES,
} from "./action-library-variants";

export const ACTION_LIBRARY_SOURCE = "admin";

const idempotency = createMockIdempotency<LibraryAction>();
const saved = new Map<string, LibraryAction[]>();
let made = 0;

const variant = () => variantFor(ACTION_LIBRARY_SOURCE) ?? "";

function stored(workspaceId: string): LibraryAction[] {
  const held = saved.get(workspaceId);
  if (held) return held;
  const shape =
    ACTION_LIBRARY_SHAPES[variant() as keyof typeof ACTION_LIBRARY_SHAPES];
  const empty = scenarioFor(ACTION_LIBRARY_SOURCE) === "empty";
  const start = empty
    ? actionLibraryFixtures.empty
    : actionLibraryFixtures[shape ?? "exportActions"];
  return structuredClone(start);
}

export function mockCauses(): CauseFamilyPage {
  const none = variant() === ACTION_LIBRARY_NO_CAUSES;
  const { empty, exportCauses } = actionLibraryCausesFixtures;
  return structuredClone(none ? empty : exportCauses);
}

export function mockLibrary(
  workspaceId: string,
  retired: boolean,
): LibraryActionList {
  const shown = stored(workspaceId).filter(
    (action) => retired || action.retired_at === null,
  );
  return {
    data: shown.map(forRole),
    truncated: false,
    withheld_actions: withheldAdd(),
  };
}

function guard(): void {
  const failure =
    ACTION_LIBRARY_WRITE_FAILURES[
      variant() as keyof typeof ACTION_LIBRARY_WRITE_FAILURES
    ];
  if (failure) throw structuredClone(actionLibraryProblems[failure]);
  if (!canManageLibrary()) throw structuredClone(problemFixtures.forbidden);
}

function held(workspaceId: string, id: string, ifMatch: string | null) {
  const action = stored(workspaceId).find((each) => each.id === id);
  if (!action || action.retired_at) {
    throw structuredClone(actionLibraryProblems.gone);
  }
  if (ifMatch !== `"${action.version}"`) {
    throw structuredClone(actionLibraryProblems.contentChanged);
  }
  return action;
}

const you = () => ({ id: MEMBER.id, name: MEMBER.display_name });

function replace(workspaceId: string, next: LibraryAction): LibraryAction {
  const library = stored(workspaceId);
  const at = library.findIndex((each) => each.id === next.id);
  if (at >= 0) library[at] = next;
  else library.push(next);
  saved.set(workspaceId, library);
  return forRole(next);
}

export function addMockAction(
  workspaceId: string,
  body: LibraryActionCreate,
  key: string,
): LibraryAction {
  return idempotency.run(key, body, () => {
    guard();
    made += 1;
    const id = `019a7b3f-0000-7000-8000-${String(made).padStart(12, "0")}`;
    const action: LibraryAction = {
      ...body,
      id,
      written_by: you(),
      created_at: new Date().toISOString(),
      updated_by: null,
      updated_at: null,
      retired_at: null,
      retired_by: null,
      version: 1,
      allowed_actions: [],
      withheld_actions: [],
    };
    return replace(workspaceId, action);
  });
}

export function updateMockAction(
  workspaceId: string,
  id: string,
  body: LibraryActionUpdate,
  ifMatch: string | null,
): LibraryAction {
  guard();
  const action = held(workspaceId, id, ifMatch);
  const at = new Date().toISOString();
  const next = { ...action, ...body, updated_by: you(), updated_at: at };
  return replace(workspaceId, { ...next, version: action.version + 1 });
}

export function retireMockAction(
  workspaceId: string,
  id: string,
  ifMatch: string | null,
): LibraryAction {
  guard();
  const action = held(workspaceId, id, ifMatch);
  const retired = { retired_at: new Date().toISOString(), retired_by: you() };
  return replace(workspaceId, {
    ...action,
    ...retired,
    version: action.version + 1,
  });
}

export function resetMockActionLibrary(): void {
  idempotency.reset();
  saved.clear();
  made = 0;
}
// Mock only: J13's library per workspace in memory, the variant's start, If-Match checked, keys replayed and forced failures.
