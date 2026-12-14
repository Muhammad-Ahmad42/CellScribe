import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const openapi = new URL("../openapi/", import.meta.url);
const root = readFileSync(new URL("cellscribe.yaml", openapi), "utf8");
const pathFiles = readdirSync(new URL("paths/", openapi)).filter((name) =>
  name.endsWith(".yaml"),
);
const sources = pathFiles.map((name) => ({
  name,
  text: readFileSync(new URL(`paths/${name}`, openapi), "utf8"),
}));

const READS_SENT_AS_POST = ["invitation-preview.yaml"];
const TOKEN_PATHS = ["invitation-preview.yaml", "invitation-accept.yaml"];
const HOOKS = ["mail-routing-hook.yaml"];
const PUBLIC_READS = ["field-config.yaml"];
const DEVICE_SIGN_OUT = ["device-sign-out.yaml"];
const PHONE_WRITES = ["visit-finish.yaml", "field-sessions.yaml", "field-session-results.yaml"];
const DEVICE_TOKEN_PATHS = ["device-me.yaml", ...DEVICE_SIGN_OUT, ...PHONE_WRITES];
const FRESH_CHECK_WRITES = ["agent-settings.yaml", "api-keys.yaml", "integrations.yaml", "membership-end.yaml",
  "membership.yaml", "memberships.yaml", "organisation-invitation-resend.yaml", "organisation-invitation-withdraw.yaml",
  "organisation-invitations.yaml", "organisation-sso.yaml", "organisation-user-deactivate.yaml",
  "organisation-user-reactivate.yaml", "organisation-workspace-admins.yaml", "support-grant-extend.yaml",
  "support-grants.yaml"];
const BASE_PATHS = [
  /^\/v1\/me$/,
  /^\/v1\/devices(?:\/me(?:\/sign-out)?)?$/,
  /^\/v1\/public\/field-config$/,
  /^\/v1\/workspaces\/\{ws\}\//,
  /^\/v1\/organisations\/\{organisationId\}(?:\/|$)/,
  /^\/v1\/invitations\/(?:preview|accept)$/,
  /^\/v1\/hooks\/mail-routing$/,
];

function yamlTexts(folder: string): string[] {
  return readdirSync(new URL(folder, openapi))
    .filter((name) => name.endsWith(".yaml"))
    .map((name) => readFileSync(new URL(`${folder}${name}`, openapi), "utf8"));
}

const allTexts = ["", "paths/", "schemas/", "examples/"].flatMap(yamlTexts);

function without(names: string[]) {
  return sources.filter(({ name }) => !names.includes(name));
}

function withMethod(method: string) {
  return sources.filter(({ text }) => new RegExp(`^${method}:`, "m").test(text));
}

function missing(files: typeof sources, needle: string): string[] {
  return files.filter(({ text }) => !text.includes(needle)).map(({ name }) => name);
}

describe("the contract's conventions (DID · Conventions; 07 §5)", () => {
  it("wires every path file into the root", () => {
    const orphans = pathFiles.filter((name) => !root.includes(`./paths/${name}`));
    expect(orphans).toEqual([]);
  });

  it("puts every path under a workspace or an organisation, except /v1/me, the device's three, the field config, the invitation's two and the hook", () => {
    const keys = [...root.matchAll(/^ {2}(\/\S+):/gm)].map((match) => match[1] ?? "");
    const outside = keys.filter((key) => !BASE_PATHS.some((base) => base.test(key)));
    expect(keys.length).toBe(pathFiles.length);
    expect(outside).toEqual([]);
  });

  it("takes an Idempotency-Key on every POST that creates or sends, but the hook, which dedupes by Message-ID, and the sign-out, which a repeat finds done", () => {
    expect(missing(withMethod("post"), "parameters.yaml#/IdempotencyKey")).toEqual([...DEVICE_SIGN_OUT, ...READS_SENT_AS_POST, ...HOOKS]);
  });

  it("opens only the invitation preview and the field config to a caller with no session (07 §17 item 7)", () => {
    const open = sources.filter(({ text }) => /^ +security: \[\]$/m.test(text));
    expect(open.map(({ name }) => name)).toEqual([...PUBLIC_READS, "invitation-preview.yaml"]);
    const preview = open.find(({ name }) => name === "invitation-preview.yaml");
    expect(preview?.text).toMatch(/const: no-store/);
    expect(preview?.text).toMatch(/const: no-referrer/);
  });

  it("takes If-Match on every PATCH and answers 412 and 428", () => {
    const patches = withMethod("patch");
    expect(patches.length).toBeGreaterThan(0);
    expect(missing(patches, "parameters.yaml#/IfMatch")).toEqual([]);
    expect(missing(patches, '"412"')).toEqual([]);
    expect(missing(patches, '"428"')).toEqual([]);
  });

  it("answers 401, 404, 429 and 5XX with the shared problem responses", () => {
    for (const needle of ["#/TooManyRequests", "#/ServerError"]) {
      expect(missing(sources, needle)).toEqual([]);
    }
    expect(missing(without([...READS_SENT_AS_POST, ...HOOKS, ...PUBLIC_READS, ...DEVICE_TOKEN_PATHS]), "#/Unauthorized")).toEqual([]);
    expect(missing(sources.filter(({ name }) => DEVICE_TOKEN_PATHS.includes(name)), "#/DeviceTokenRefused")).toEqual([]);
    expect(missing(without([...TOKEN_PATHS, ...HOOKS]), "#/NotFound")).toEqual([]);
  });

  it("answers a token's holder with not valid, used and expired apart, the same on both paths (A2-Q4)", () => {
    const tokens = sources.filter(({ name }) => TOKEN_PATHS.includes(name));
    for (const needle of ['"404": { $ref: ../responses-invitations.yaml#/InvitationInvalid }', "#/InvitationUsed", "#/InvitationExpired"]) {
      expect(missing(tokens, needle)).toEqual([]);
    }
  });

  it("pages every list that takes a cursor with data and next_cursor", () => {
    const lists = sources.filter(({ text }) => text.includes("parameters.yaml#/Cursor"));
    expect(lists.length).toBeGreaterThan(0);
    expect(lists.filter(({ text }) => !/-page\.yaml#\/\w+Page/.test(text)).map(({ name }) => name)).toEqual([]);
  });

  it("stamps every card read of D1 and E6 with a required, server-set checked_at", () => {
    const cards = ["load-page", "report-page", "report-read", "approval-page", "issue-page",
      "episode-page", "note-page", "approvals-summary", "run", "kpi-summary", "network-health"];
    const unstamped = cards.filter((name) => {
      const text = readFileSync(new URL(`schemas/${name}.yaml`, openapi), "utf8");
      return !/(- checked_at\n|checked_at\])/.test(text) || !/^ +checked_at:\n +type: string\n +format: date-time$/m.test(text);
    });
    expect(unstamped).toEqual([]);
  });

  it("uses only UUIDs with a valid version and variant (RFC 9562)", () => {
    const uuids = allTexts.flatMap((text) => text.match(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g) ?? []);
    const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(uuids.length).toBeGreaterThan(0);
    expect([...new Set(uuids.filter((uuid) => !valid.test(uuid)))]).toEqual([]);
  });

  it("holds only fixture tokens and example addresses", () => {
    const tokens = allTexts.flatMap((text) => [...text.matchAll(/\btoken: ([\w-]+)/g)].map((match) => match[1]));
    const addresses = allTexts.flatMap((text) => text.match(/[\w.-]+@[a-z0-9.-]+\.[a-z]+/g) ?? []);
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.filter((token) => token !== "inv-new")).toEqual([]);
    expect(addresses.filter((address) => !/(?:@example\.com|\.example)$/.test(address))).toEqual([]);
  });

  it("uses every schema file, since the root no longer lists them", () => {
    const generated = readFileSync(new URL("../generated/schema.ts", import.meta.url), "utf8");
    const names = yamlTexts("schemas/").flatMap((text) => [...text.matchAll(/^(\w+):/gm)].map((match) => match[1]));
    expect(names.filter((name) => !new RegExp(`^ {8}${name}: `, "m").test(generated))).toEqual([]);
  });

  it("bounds the text a person may send", () => {
    const bounded = ["note-update", "reply-update", "organisation-update", "workspace-create", "invitation-request",
      "cause-label-request", "run-cells", "complaint-draft", "me-update", "membership-create", "membership-update",
      "workspace-settings-update", "column-map-update", "sender-entry", "branding-update", "support-grant-page",
      "recipient-list-create", "schedule-create", "library-action-create", "cell-correction", "change-create",
      "question-create", "knowledge-upload", "compliance-pack-parts", "sso-settings-update", "integration-create",
      "api-key-create", "device-code", "plan-change", "visit-create", "visit-finish", "field-session-create",
      "field-upload-batches", "field-upload-results"];
    const unbounded = bounded.filter(
      (name) => !/^ +maxLength: \d+$/m.test(readFileSync(new URL(`schemas/${name}.yaml`, openapi), "utf8")),
    );
    expect(unbounded).toEqual([]);
  });

  it("states an audit event on each write of the batch 3 screens and the settings pages (07 §9)", () => {
    const writes = ["note.yaml", "reply.yaml", "issue-labels.yaml", "approval-decision.yaml", "organisation.yaml",
      "organisation-workspaces.yaml", "organisation-invitations.yaml", "invitation-accept.yaml", "setup-step.yaml",
      "runs.yaml", "run-cancel.yaml", "run-retry.yaml", "files.yaml", "agent-run-rerun.yaml", "job-retry.yaml",
      "replies-export.yaml", "quarantine-email.yaml", "quarantine-release.yaml", "quarantine-allow-sender.yaml",
      "complaint-send-for-approval.yaml", "reports.yaml", "organisation-workspace-admins.yaml", "memberships.yaml",
      "membership.yaml", "membership-end.yaml", "organisation-user-deactivate.yaml", "organisation-user-reactivate.yaml",
      "organisation-invitation-resend.yaml", "organisation-invitation-withdraw.yaml", "me.yaml",
      "workspace-settings.yaml", "kpi.yaml", "source.yaml", "source-test.yaml", "column-map.yaml", "file-loads.yaml",
      "topology-imports.yaml", "agent-settings.yaml", "approvers.yaml", "sender-allowlist.yaml",
      "sender-allowlist-entry.yaml", "file-rules.yaml", "branding.yaml", "branding-logo.yaml", "support-grants.yaml",
      "support-grant-extend.yaml", "support-grant-end.yaml", "recipient-lists.yaml", "recipient-list-changes.yaml",
      "recipient-list-change-withdraw.yaml", "schedules.yaml", "schedule.yaml", "schedule-pause.yaml",
      "schedule-resume.yaml", "alert-rules.yaml", "alert-rule.yaml", "alert-rule-pause.yaml", "alert-rule-resume.yaml",
      "library-actions.yaml", "library-action.yaml", "library-action-retire.yaml", "audit-verify.yaml",
      "audit-export.yaml", "issue.yaml", "issues-triage.yaml", "cell.yaml", "changes.yaml", "change-verifications.yaml",
      "verification-acceptance.yaml", "report-file.yaml", "questions.yaml", "knowledge-documents.yaml", "compliance-pack-approval.yaml",
      "compliance-pack-cover-note.yaml", "organisation-sso.yaml", "organisation-sso-test.yaml", "integrations.yaml",
      "integration-test.yaml", "api-keys.yaml", "api-key.yaml", "device.yaml", "device-codes.yaml",
      "device-enrolment.yaml", "device-sign-out.yaml", "organisation-subscription-change.yaml", "organisation-payment-session.yaml",
      "organisation-licence.yaml", "visits.yaml", "visit.yaml", "field-session-export.yaml", "change-proposals.yaml",
      "visit-finish.yaml", "field-sessions.yaml"];
    const silent = sources.filter(
      ({ name, text }) => writes.includes(name) && !/audit\s+event/.test(text),
    );
    expect(silent.map(({ name }) => name)).toEqual([]);
  });

  it("answers 403 with the roles that would allow it, on every path a member reaches (0010 · R6)", () => {
    const forbidden = readFileSync(new URL("responses.yaml", openapi), "utf8");
    const shared = /"403": \{ \$ref: \.\.\/(?:responses\.yaml#\/(?:Forbidden|MfaRequired)|responses-decisions\.yaml#\/ApprovalWithheld) \}/;
    const bare = without(["invitation-accept.yaml", ...HOOKS, ...PUBLIC_READS, ...DEVICE_SIGN_OUT]).filter(({ text }) => !shared.test(text));
    expect(bare.map(({ name }) => name)).toEqual([]);
    expect(forbidden).toMatch(/required_roles: \[Reviewer, Manager\]/);
    expect(forbidden).toMatch(/required_roles: \[Workspace admin\]/);
  });

  it("answers mfa-required, with its window, on every write that needs a fresh two-step check (0010 · Values)", () => {
    const fresh = sources.filter(({ text }) => text.includes("#/MfaRequired"));
    expect(fresh.map(({ name }) => name).sort()).toEqual(FRESH_CHECK_WRITES);
    expect(missing(fresh, "max_age_minutes: ")).toEqual([]);
  });

  it("answers every 202 with a job link (DID · Conventions: long work), but the hook's, the same for every address", () => {
    const accepted = without(HOOKS).filter(({ text }) => text.includes('"202":'));
    const linked = accepted.filter(({ text }) => {
      const schema = /"202":[\s\S]*?\.\.\/schemas\/([\w-]+\.yaml)#\/\w+/.exec(text)?.[1] ?? "";
      return readFileSync(new URL(`schemas/${schema}`, openapi), "utf8").includes("job-ref.yaml#/JobRef");
    });
    expect(accepted.length).toBeGreaterThan(3);
    expect(linked).toEqual(accepted);
  });

  it("marks every path that calls itself inferred with x-cellscribe-label", () => {
    const inferred = sources.filter(({ text }) => /description: >-\n\s+Inferred/.test(text));
    expect(inferred.length).toBeGreaterThan(10);
    expect(missing(inferred, "x-cellscribe-label: inferred")).toEqual([]);
  });

  it("answers a decision's stale hash with 412 and a decided item with 409", () => {
    const decision = sources.find(({ name }) => name === "approval-decision.yaml");
    expect(decision?.text).toContain("#/ContentChanged");
    expect(decision?.text).toContain("#/AlreadyDecided");
  });
});
// Tests the contract's conventions over its files: wiring, base path, keys, If-Match, errors, cursor pages and examples.
