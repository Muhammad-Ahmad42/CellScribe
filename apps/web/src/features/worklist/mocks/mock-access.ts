import type { Capability } from "@/config/capabilities";
import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type { Issue, Note, WithheldAction } from "../lib/worklist-types";

function held(): Capability[] {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  return role ? capabilitiesOf(role, release, "workspace") : [];
}

function missing(action: string, capability: Capability): WithheldAction {
  const roles = CAPABILITY_GRANTS[capability].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    action,
    code: "missing_capability",
    reason: `Needs the ${roles.join(" or ")} role.`,
    required_roles: roles,
  };
}

function replaced(action: string): WithheldAction {
  return {
    action,
    code: "superseded",
    reason: "A newer analysis replaced this issue.",
    required_roles: [],
  };
}

type NoteAction = Note["allowed_actions"][number];

const NEEDS: Record<NoteAction, Capability> = {
  edit: "notes.edit",
  select_actions: "notes.edit",
  approve: "notes.approve",
  reject: "notes.approve",
};

export function noteForRole(
  note: Note,
  { superseded, refused }: { superseded: boolean; refused: boolean },
): Note {
  const caps = held().filter((cap) => !refused || cap !== "notes.approve");
  const lacking = note.allowed_actions.filter(
    (action) => superseded || !caps.includes(NEEDS[action]),
  );
  const withheld = lacking.map((action) =>
    superseded ? replaced(action) : missing(action, NEEDS[action]),
  );
  return {
    ...note,
    allowed_actions: note.allowed_actions.filter(
      (action) => !lacking.includes(action),
    ),
    withheld_actions: [...withheld, ...note.withheld_actions],
    actions: note.actions.map((item) =>
      lacking.includes("select_actions") ? { ...item, allowed: false } : item,
    ),
  };
}

export function issueForRole(issue: Issue): Issue {
  const superseded = issue.run.state === "superseded";
  if (held().includes("issues.label") && !superseded) return issue;
  return {
    ...issue,
    causes: issue.causes.map((cause) => ({
      ...cause,
      allowed_actions: [],
      withheld_actions: cause.allowed_actions.map((action) =>
        superseded ? replaced(action) : missing(action, "issues.label"),
      ),
    })),
  };
}
// Mock only: what the signed-in preset may do with a note or a cause, withheld with "Needs the … role." as the API would answer.
