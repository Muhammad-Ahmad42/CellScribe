import type { Capability } from "@/config/capabilities";
import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type {
  EpisodeTriage,
  IssueTriage,
  IssueTriageUpdate,
  WorklistRow,
} from "../lib/worklist-page-types";
import type { WithheldAction } from "../lib/worklist-types";
import { assigneesNorth } from "./filter-options.fixtures";
import { variant } from "./mock-reads";
import { allowedFor } from "./worklist-page-rows";

const issues = new Map<string, IssueTriage>();
const episodes = new Map<string, EpisodeTriage>();

export function resetMockTriage() {
  issues.clear();
  episodes.clear();
}

function canTriage(): boolean {
  if (variant() === "worklistViewer") return false;
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  const held: Capability[] = role
    ? capabilitiesOf(role, release, "workspace")
    : [];
  return held.includes("issues.triage");
}

function withheld(action: string): WithheldAction {
  const roles = CAPABILITY_GRANTS["issues.triage"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    action,
    code: "missing_capability",
    reason: `Needs the ${roles.join(" or ")} role.`,
    required_roles: roles,
  };
}

function forRole<T extends IssueTriage | EpisodeTriage>(triage: T): T {
  if (canTriage()) return triage;
  return {
    ...triage,
    allowed_actions: [],
    withheld_actions: triage.allowed_actions.map(withheld),
  };
}

export function heldTriage(issueId: string, base: IssueTriage): IssueTriage {
  return forRole(issues.get(issueId) ?? base);
}

export function withTriage(row: WorklistRow): WorklistRow {
  if (row.kind === "issue") {
    return { ...row, triage: heldTriage(row.id, row.triage) };
  }
  return { ...row, triage: forRole(episodes.get(row.id) ?? row.triage) };
}

const personOf = (id: string | null) =>
  assigneesNorth.data.find((person) => person.id === id) ?? null;

export function applyIssue(
  base: IssueTriage,
  change: IssueTriageUpdate,
): IssueTriage {
  const next: IssueTriage = {
    ...(issues.get(base.issue_id) ?? base),
    state: change.state,
    assignee: change.state === "assigned" ? personOf(change.assignee_id) : null,
    dismiss_reason: change.state === "dismissed" ? change.dismiss_reason : null,
    allowed_actions: allowedFor(change.state),
  };
  next.version += 1;
  issues.set(base.issue_id, next);
  return next;
}

export function applyEpisode(
  id: string,
  base: EpisodeTriage,
  change: IssueTriageUpdate,
) {
  episodes.set(id, {
    ...base,
    state: change.state,
    assignee: change.state === "assigned" ? personOf(change.assignee_id) : null,
    allowed_actions: allowedFor(change.state).filter((a) => a !== "dismiss"),
  });
}

export const mayTriage = canTriage;
// Mock only: the triage each issue and episode holds after a write this visit, and what the signed-in preset may do.
