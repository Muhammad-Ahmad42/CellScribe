import { describe, expect, it } from "vitest";

import { agentToolValues, emailStateValues, type components, type operations } from "../generated/schema.ts";

type Schemas = components["schemas"];
type Accepts<T, V> = [V] extends [T] ? true : false;
type HtmlKeys<T> = Extract<keyof T, `${string}html${string}`>;

const KEY = "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b";
const HELD = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";
const ME = { id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60", name: "Muhammad Aziz" };

const noDetail = {
  code: null,
  step: null,
  at: null,
  approver_label: null,
  waiting_since: null,
  waiting_for_you: false,
  released_by_name: null,
} as const;

const heldRow = {
  id: HELD,
  thread_id: "019a8d26-0a1b-7c2d-9e3f-4a5b6c7d8e04",
  received_at: "2026-11-18T03:12:00Z",
  sender: { name: null, address: "billing@unknown-sender.example" },
  subject: "Account statement",
  email_type: "unknown",
  confidence: null,
  unclassified_reason: "held_at_gate",
  attachment_count: 1,
  state: "quarantined",
  state_detail: { ...noDetail, hold_reason: "sender_not_allowed" },
} satisfies Schemas["EmailListItem"];

const heldBody: Schemas["Email"]["body"] = null;

const infected = {
  id: "019a8d2d-4b5c-7d6e-8f7a-8b9c0d1e2f01",
  from: { address: "r.engineer@example.com", display_name: null },
  subject: "Week 46 KPI export",
  received_at: "2026-11-18T04:30:00Z",
  held_at: "gate",
  reasons: ["infected"],
  attachment_count: 1,
  checks: {
    allowlist: { result: "passed" },
    authentication: { result: "passed", results: { spf: "pass", dkim: "pass", dmarc: "pass" } },
    attachments: { result: "failed" },
    rate_limit: { result: "passed" },
  },
  attachments: [
    { name: "week46_kpis.zip", media_type: "application/zip", size_bytes: 2400000, verdict: "infected", threat_name: "Eicar-Test-Signature" },
  ],
  body_text: null,
  sender_allowed: true,
  status: "held",
  released_by: null,
  released_at: null,
  allowed_actions: ["delete"],
  withheld_actions: [
    { action: "release", code: "infected_attachment", reason: "An attachment failed the virus scan.", required_roles: [] },
  ],
} satisfies Schemas["QuarantinedEmail"];

const released = {
  email_id: HELD,
  released_by: ME,
  released_at: "2026-11-18T05:31:00Z",
  job: { id: "1852" },
} satisfies Schemas["QuarantineReleaseAccepted"];

const failedJob = {
  id: "1838",
  label: "Load a file",
  step: "Read the files",
  state: "failed",
  attempts: 3,
  max_attempts: 3,
  run_after: "2026-11-18T05:12:00Z",
  queued_at: "2026-11-18T04:41:00Z",
  started_at: null,
  failed_at: "2026-11-18T05:12:00Z",
  file: { name: "KPI_LTE_18Nov.xlsx", load_id: null },
  target: { kind: "load", id: "019a8d25-6f7a-7b8c-9d9e-0f1a2b3c4d01" },
  failure: { code: "attempts_exhausted", trace_id: "7f3a91c2" },
  allowed_actions: ["retry"],
  withheld_actions: [],
} satisfies Schemas["QueueJob"];

const careAgentCell = {
  id: 4182,
  name: "NR_0412_2",
  site_label: "site 0412 · sector 2",
  result: "below_normal",
  result_label: "Below its normal since 15 Nov",
} satisfies Schemas["ComplaintCell"];

const rerun = { run_id: "019a8d23-4d5e-7f6a-8b7c-8d9e0f1a2b01", attempt: 2, job: { id: "1851" } } satisfies Schemas["AgentRunRerunAccepted"];

type RepliesQuery = operations["listReplies"]["parameters"]["query"];
type RerunHeaders = operations["rerunAgentRun"]["parameters"]["header"];
type ReleaseHeaders = operations["releaseQuarantinedEmail"]["parameters"]["header"];
type DeleteHeaders = operations["deleteQuarantinedEmail"]["parameters"]["header"];
type SendHeaders = operations["sendComplaintForApproval"]["parameters"]["header"];

const sentFilter: RepliesQuery = { state: "sent", release: "after_approval", kind: ["reply", "complaint_reply"] };
const keyed: [RerunHeaders, ReleaseHeaders, DeleteHeaders, SendHeaders] = [
  { "Idempotency-Key": KEY },
  { "Idempotency-Key": KEY },
  { "Idempotency-Key": KEY },
  { "Idempotency-Key": KEY },
];

const heldHasNoHtml: [HtmlKeys<Schemas["QuarantinedEmail"]>] extends [never] ? true : false = true;
const targetNeedsItsId: Accepts<Schemas["JobTarget"], { kind: "load" }> = false;
const listNeedsState: Accepts<RepliesQuery, { release: "on_its_own" }> = false;
const rerunOnly: Accepts<Schemas["AgentRun"]["allowed_actions"][number], "approve"> = false;
const outgoingBody: Schemas["OutgoingMessage"]["body"] = { html: "<p>Dear Service Quality Desk,</p>", text: "Dear Service Quality Desk," };

describe("the generated shapes of F1 to F4, F6 to F8 and O6", () => {
  it("type F2's row held at the gate as Unknown, with no confidence and its reason", () => {
    expect(heldRow.confidence).toBeNull();
    expect(heldRow.state_detail.hold_reason).toBe("sender_not_allowed");
  });

  it("keep held mail as masked text only, with no HTML field (P66)", () => {
    expect(heldHasNoHtml).toBe(true);
    expect(heldBody).toBeNull();
    expect(infected.body_text).toBeNull();
  });

  it("withhold the release of an email with an infected file, and answer a release with a job link", () => {
    expect(infected.allowed_actions).not.toContain("release");
    expect(infected.withheld_actions[0]?.code).toBe("infected_attachment");
    expect(released.job.id).toMatch(/^[0-9]+$/);
  });

  it("type F4's failed job with its target as a kind and an ID (0010 · F4-Q3)", () => {
    expect(failedJob.target.kind).toBe("load");
    expect(targetNeedsItsId).toBe(false);
  });

  it("leave a complaint cell's figures out for a caller without kpis.read (0010 · F8-Q7)", () => {
    expect("figures" in careAgentCell).toBe(false);
  });

  it("filter F6 to sent replies by release and several kinds", () => {
    expect(sentFilter.kind).toHaveLength(2);
    expect(listNeedsState).toBe(false);
  });

  it("take an Idempotency-Key on run again, release, delete and send for approval", () => {
    expect(keyed.every((headers) => headers["Idempotency-Key"] === KEY)).toBe(true);
    expect(rerun.attempt).toBe(2);
    expect(rerunOnly).toBe(false);
  });

  it("keep F2's seven states and the architecture's fourteen tools", () => {
    expect(emailStateValues).toEqual(["processing", "sent", "waiting", "quarantined", "failed", "asked_sender", "handed_over"]);
    expect(agentToolValues).toHaveLength(14);
  });

  it("give O6 the message's HTML and text parts", () => {
    expect(outgoingBody.text).toContain("Service Quality Desk");
  });
});
// Tests that the generated email agent types accept the specs' fixture shapes and refuse what the contract does not allow.
