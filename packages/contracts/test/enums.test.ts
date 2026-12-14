import { describe, expect, it } from "vitest";

import {
  approvalOutcomeValues,
  approvalReasonCodeValues,
  approvalStateValues,
  approvalSubjectTypeValues,
  capabilityValues,
  causeVerdictValues,
  emailTypeValues,
  factKindValues,
  faultFamilyValues,
  fieldErrorCodeValues,
  fileStatusStateValues,
  fileStepValues,
  flagNameValues,
  holdReasonValues,
  invitationStateValues,
  liveEventTypeValues,
  loadFileStateValues,
  missingCodeValues,
  noteStateValues,
  notificationKindValues,
  organisationKindValues,
  runKindValues,
  runStateValues,
  runStepKeyValues,
  runStepStateValues,
  runTriggerValues,
  serviceAlertKindValues,
  setupPartValues,
  setupStepKeyValues,
  setupStepStateValues,
  severityValues,
} from "../generated/schema.ts";

const WORD = "[a-z][a-z0-9]*(?:_[a-z0-9]+)*";
const CAPABILITY = new RegExp(`^${WORD}\\.${WORD}(?:\\.${WORD})?$`);
const SNAKE_CASE = new RegExp(`^${WORD}$`);

const ORGANISATION_CAPABILITIES = [
  "organisations.manage",
  "workspaces.read",
  "workspaces.manage",
  "users.manage",
  "members.manage",
  "roles.read",
  "sso.manage",
  "usage.read",
  "billing.manage",
  "licence.read",
  "licence.manage",
  "deployments.read",
];

const FOLLOWED_EVENT_TYPES = [
  "approval.requested",
  "approval.decided",
  "membership.changed",
  "notification.created",
  "notification.read",
  "reset",
  "job.progress",
  "load.failed",
  "issue.created",
  "cause.labelled",
  "report.ready",
  "report.sent",
  "reply.updated",
  "reply.sent",
  "quarantine.changed",
  "agent_run.updated",
];

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

describe("Capability", () => {
  it("follows <resource>.<verb>[.<qualifier>] in lowercase snake_case", () => {
    expect(capabilityValues.filter((value) => !CAPABILITY.test(value))).toEqual(
      [],
    );
  });

  it("has no duplicates", () => {
    expect(duplicates(capabilityValues)).toEqual([]);
  });

  it("holds the 07b registry: 12 organisation capabilities first, then 85 workspace ones", () => {
    expect(capabilityValues.slice(0, ORGANISATION_CAPABILITIES.length)).toEqual(
      ORGANISATION_CAPABILITIES,
    );
    expect(capabilityValues).toHaveLength(97);
  });
});

describe("FlagName", () => {
  it("is snake_case", () => {
    expect(flagNameValues.filter((value) => !SNAKE_CASE.test(value))).toEqual(
      [],
    );
  });

  it("has no duplicates", () => {
    expect(duplicates(flagNameValues)).toEqual([]);
  });

  it("holds the 21 flags of the 06b table", () => {
    expect(flagNameValues).toHaveLength(21);
  });
});

describe("LiveEventType", () => {
  it("lists every event type the frame, its notifications, the batch 3.1 screens and quarantine follow", () => {
    expect([...liveEventTypeValues].sort()).toEqual(
      [...FOLLOWED_EVENT_TYPES].sort(),
    );
  });

  it("has no duplicates", () => {
    expect(duplicates(liveEventTypeValues)).toEqual([]);
  });
});
describe("the notification enums", () => {
  it.each([
    ["NotificationKind", notificationKindValues, 11],
    ["EmailType", emailTypeValues, 7],
    ["HoldReason", holdReasonValues, 10],
    ["ServiceAlertKind", serviceAlertKindValues, 6],
  ] as const)("%s is snake_case, unique and complete", (_, values, size) => {
    expect(values.filter((value) => !SNAKE_CASE.test(value))).toEqual([]);
    expect(duplicates(values)).toEqual([]);
    expect(values).toHaveLength(size);
  });
});

describe("the enums of sign-in and setup", () => {
  it.each([
    ["OrganisationKind", organisationKindValues, 2],
    ["InvitationState", invitationStateValues, 4],
    ["FieldErrorCode", fieldErrorCodeValues, 14],
    ["SetupStepKey", setupStepKeyValues, 7],
    ["SetupStepState", setupStepStateValues, 5],
    ["SetupPart", setupPartValues, 9],
  ] as const)("%s is snake_case, unique and complete", (_, values, size) => {
    expect(values.filter((value) => !SNAKE_CASE.test(value))).toEqual([]);
    expect(duplicates(values)).toEqual([]);
    expect(values).toHaveLength(size);
  });

  it("keeps the setup steps in the inventory's order, each a part that can go unread", () => {
    expect(setupStepKeyValues.slice(0, 4)).toEqual(["connect_data", "first_file", "data_health", "schedule"]);
    expect(setupPartValues).toEqual([...setupStepKeyValues, "mailbox", "schedules"]);
  });
});

describe("the enums of the six designed screens", () => {
  it.each([
    ["Severity", severityValues, 3],
    ["RunState", runStateValues, 7],
    ["RunKind", runKindValues, 3],
    ["NoteState", noteStateValues, 5],
    ["ApprovalState", approvalStateValues, 3],
    ["ApprovalOutcome", approvalOutcomeValues, 3],
    ["ApprovalReasonCode", approvalReasonCodeValues, 13],
    ["CauseVerdict", causeVerdictValues, 3],
  ] as const)("%s is snake_case, unique and complete", (_, values, size) => {
    expect(values.filter((value) => !SNAKE_CASE.test(value))).toEqual([]);
    expect(duplicates(values)).toEqual([]);
    expect(values).toHaveLength(size);
  });

  it("keeps severity in the order critical, major, minor (02 · S11)", () => {
    expect(severityValues).toEqual(["critical", "major", "minor"]);
  });

  it("names the approval subject types as 07b §2 does", () => {
    expect([...approvalSubjectTypeValues].sort()).toEqual(
      [
        "note",
        "reply",
        "complaint_reply",
        "external_reply",
        "report",
        "compliance_pack",
        "ticket",
        "change_draft",
        "recipient_list_change",
      ].sort(),
    );
  });

  it("holds other, the reason that needs a note (P100)", () => {
    expect(approvalReasonCodeValues).toContain("other");
  });
});
describe("the enums of the analysis flow (E1 to E5, D7, O5)", () => {
  it.each([
    ["RunTrigger", runTriggerValues, 3],
    ["RunStepKey", runStepKeyValues, 8],
    ["RunStepState", runStepStateValues, 5],
    ["FileStep", fileStepValues, 5],
    ["FileStatus.state", fileStatusStateValues, 6],
    ["LoadFile.state", loadFileStateValues, 7],
    ["MissingCode", missingCodeValues, 11],
    ["FaultFamily", faultFamilyValues, 8],
    ["FactKind", factKindValues, 6],
  ] as const)("%s is snake_case, unique and complete", (_, values, size) => {
    expect(values.filter((value) => !SNAKE_CASE.test(value))).toEqual([]);
    expect(duplicates(values)).toEqual([]);
    expect(values).toHaveLength(size);
  });

  it("keeps E5's eight steps in the order the Glass board draws them", () => {
    expect(runStepKeyValues).toEqual(["read_files", "check_data_health", "compare_baselines", "match_signatures",
      "rank_impact", "find_causes", "write_notes", "check_numbers"]);
  });

  it("scans every file before it is checked, as its first step (0010 · E3-Q2)", () => {
    expect(fileStepValues[0]).toBe("waiting_for_scan");
    expect(fileStatusStateValues).toContain("infected");
  });
});
// Tests the contract's enums: naming, no duplicates, registry counts, event types, notification, setup, screen and analysis enums.
