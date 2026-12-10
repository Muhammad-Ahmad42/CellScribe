import { appError } from "@/lib/errors";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  ApproverCandidate,
  Approvers,
  ApproversUpdate,
} from "../schemas/approvers-schema";
import type { Versioned } from "../services/agent-settings-service";
import {
  accessFor,
  etagOf,
  readableOrFail,
  writableOrFail,
} from "./agent-settings-mock-access";
import {
  agentSettingsProblems,
  failRead,
  failSave,
  variant,
} from "./agent-settings-problems";
import { approversFixtures } from "./approvers.fixtures";

const mock = { saved: null as Approvers | null };
const keys = createMockIdempotency<Versioned<Approvers>>();
const REFUSING = "approversNotAllowed";

function withRefused(saved: Approvers): Approvers {
  const { subject, person } = approversFixtures.refusedFor;
  const groups = saved.groups.map((group) =>
    group.subject_type === subject ? { ...group, people: [person] } : group,
  );
  return { ...saved, groups };
}

function savedApprovers(): Approvers {
  if (mock.saved) return mock.saved;
  if (variant() === "approversNobodyNamed") {
    return approversFixtures.nobodyNamed;
  }
  const saved = approversFixtures.northRegion;
  return variant() === REFUSING ? withRefused(saved) : saved;
}

export function mockApprovers(workspaceId: string): Versioned<Approvers> {
  readableOrFail(workspaceId);
  failRead("approvers");
  const saved = structuredClone(savedApprovers());
  const data = { ...saved, ...accessFor(workspaceId, "approvers.manage") };
  return { data, version: etagOf(saved.version) };
}

export function mockCandidates(
  workspaceId: string,
  subject: string,
): ApproverCandidate[] {
  readableOrFail(workspaceId);
  const listed = approversFixtures.candidates[subject] ?? [];
  const { subject: refusedIn, person } = approversFixtures.refusedFor;
  if (variant() !== REFUSING || subject !== refusedIn) return listed;
  const extra = {
    user_id: person.id,
    name: person.name,
    role_label: "Reviewer",
  };
  return [...listed, extra];
}

function refusal(body: ApproversUpdate) {
  if (variant() !== REFUSING) return null;
  const { subject, person } = approversFixtures.refusedFor;
  const row = body.rows.findIndex((each) => each.subject_type === subject);
  const at = body.rows[row]?.user_ids.indexOf(person.id) ?? -1;
  if (at < 0) return null;
  const { approverNotAllowed } = agentSettingsProblems;
  const fields = { [`rows.${row}.user_ids.${at}`]: ["Not allowed."] };
  return appError("validation", { ...approverNotAllowed, fields });
}

function nameOf(userId: string) {
  const everyone = Object.values(approversFixtures.candidates).flat();
  const found = everyone.find((each) => each.user_id === userId);
  return { id: userId, name: found?.name ?? "Someone" };
}

function nextApprovers(saved: Approvers, body: ApproversUpdate): Approvers {
  const groups = saved.groups.map((group) => {
    const row = body.rows.find(
      (each) => each.subject_type === group.subject_type,
    );
    if (!row || !group.editable) return group;
    return { ...group, people: row.user_ids.map(nameOf) };
  });
  const complaint_assignees = body.complaint_assignees.map(nameOf);
  return { ...saved, groups, complaint_assignees, version: saved.version + 1 };
}

export function saveMockApprovers(
  workspaceId: string,
  body: ApproversUpdate,
  key: string,
  ifMatch: string | null,
): Versioned<Approvers> {
  writableOrFail(workspaceId, "approvers.manage");
  failSave("approvers");
  const refused = refusal(body);
  if (refused) throw refused;
  return keys.run(key, body, () => {
    const saved = savedApprovers();
    if (ifMatch !== etagOf(saved.version)) {
      throw structuredClone(agentSettingsProblems.contentChanged);
    }
    mock.saved = nextApprovers(saved, body);
    return mockApprovers(workspaceId);
  });
}

export function resetMockApprovers(): void {
  mock.saved = null;
  keys.reset();
}
// Mock only: J10's approvers as the API holds them, who may be named per type, and the PUT with If-Match, a key and the 422.
