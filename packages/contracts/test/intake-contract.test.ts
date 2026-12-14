import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  holdReasonValues,
  liveEventTypeValues,
  withheldActionCodeValues,
  type components,
  type operations,
  type paths,
} from "../generated/schema.ts";

type Schemas = components["schemas"];
type Hook = operations["receiveRoutedMail"];
type Accepts<T, V> = [V] extends [T] ? true : false;

const openapi = new URL("../openapi/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, openapi), "utf8");

const root = read("cellscribe.yaml");
const hook = read("paths/mail-routing-hook.yaml");
const security = read("security.yaml");

function block(text: string, name: string): string {
  return text.split(/\n(?=\S)/).find((part) => part.startsWith(`${name}:`)) ?? "";
}

function answers(text: string): string[] {
  return [...text.matchAll(/^ {4}("?\w+"?):/gm)].map((match) => (match[1] ?? "").replaceAll('"', ""));
}

const signed: Hook["parameters"]["header"] = {
  "CellScribe-Timestamp": "1794971520",
  "CellScribe-Key-Id": "edge-2026-11",
  "CellScribe-Envelope-From": "",
  "CellScribe-Envelope-To": "kpi-reports@mail.cellscribe.example",
  "CellScribe-Auth-Results": "",
};
const rawBody: Hook["requestBody"]["content"]["message/rfc822"] = "From: billing@unknown-sender.example\r\n\r\n";
const hookHasNoPathParameters: Accepts<paths["/v1/hooks/mail-routing"]["parameters"]["path"], { ws: string }> = false;
const acceptedHasNoBody: Accepts<Hook["responses"][202]["content"], { "application/json": unknown }> = false;

const unauthenticated = {
  action: "allow_sender",
  code: "sender_not_authenticated",
  reason: "This email failed authentication, so its sender can't be trusted.",
  required_roles: [],
} satisfies Schemas["WithheldAction"];

describe("the hosted mailbox hook (07 §12; P36)", () => {
  it("sits at /v1/hooks/mail-routing, outside every workspace, with no session", () => {
    expect(root).toMatch(/^ {2}\/v1\/hooks\/mail-routing: \{ \$ref: \.\/paths\/mail-routing-hook\.yaml \}$/m);
    expect(hookHasNoPathParameters).toBe(false);
    expect(hook).not.toContain("parameters.yaml#/Workspace");
    expect(hook).not.toContain("parameters.yaml#/IdempotencyKey");
  });

  it("is internal: marked x-internal and tagged hooks, a tag that says no client calls it", () => {
    expect(hook).toMatch(/^ {2}x-internal: true$/m);
    expect(hook).toMatch(/^ {2}tags: \[hooks\]$/m);
    expect(root).toMatch(/name: hooks, description: "Internal: [^"]*No screen or client of CellScribe calls them\."/);
  });

  it("takes only its own HMAC scheme, which no other operation takes", () => {
    expect(hook).toMatch(/^ {2}security: \[\{ mailRouting: \[\] \}\]$/m);
    expect(root).toContain("mailRouting: { $ref: ./security.yaml#/mailRouting }");
    const scheme = block(security, "mailRouting");
    expect(scheme).toMatch(/type: apiKey\n {2}in: header\n {2}name: CellScribe-Signature/);
    expect(scheme).toMatch(/HMAC-SHA256/);
    expect(scheme).toMatch(/within 300 seconds/);
    expect(scheme).toMatch(/constant time/);
    expect(scheme).toMatch(/same 401/);
    const takers = readdirSync(new URL("paths/", openapi)).filter((name) => read(`paths/${name}`).includes("mailRouting"));
    expect(takers).toEqual(["mail-routing-hook.yaml"]);
  });

  it("signs the five headers it names, the envelope and the platform's results among them", () => {
    expect(Object.keys(signed)).toEqual([
      "CellScribe-Timestamp",
      "CellScribe-Key-Id",
      "CellScribe-Envelope-From",
      "CellScribe-Envelope-To",
      "CellScribe-Auth-Results",
    ]);
    for (const name of Object.keys(signed)) {
      expect(block(security, "mailRouting")).toContain(`\`${name}\``);
    }
    expect(read("parameters-hooks.yaml")).toContain("a results field the sender wrote is never read");
  });

  it("takes the raw RFC 5322 message as its body, at most 25 MiB", () => {
    expect(rawBody).toMatch(/^From: /);
    expect(hook).toMatch(/content:\n {6}message\/rfc822:\n/);
    expect(read("schemas/routed-message.yaml")).toMatch(/at most 26,214,400 bytes \(25 MiB\)/);
  });

  it("answers 202, 401, 413, 429 with Retry-After and 503, and nothing else but a server error", () => {
    expect(answers(block(hook, "post").split("  responses:\n")[1] ?? "")).toEqual(["202", "401", "413", "429", "503", "5XX"]);
    expect(acceptedHasNoBody).toBe(false);
    expect(hook).toMatch(/"401": \{ \$ref: \.\.\/responses-hooks\.yaml#\/SignatureRefused \}/);
    expect(hook).toMatch(/"429": \{ \$ref: \.\.\/responses\.yaml#\/TooManyRequests \}/);
    expect(block(read("responses.yaml"), "TooManyRequests")).toMatch(/Retry-After:\n\s+description: .+\n\s+required: true/);
    expect(hook).toMatch(/An address no mailbox\s+has gets the same 202 and nothing is written/);
  });

  it("gives every signature failure one answer with no detail", () => {
    const refused = block(read("responses-hooks.yaml"), "SignatureRefused");
    expect(refused).toMatch(/type: \/problems\/signature-invalid/);
    expect(refused).not.toMatch(/^ {8}detail:/m);
  });
});

describe("quarantine.changed (P220)", () => {
  const types = read("schemas/live-event-type.yaml");

  it("is a live event type with its own description, in step with the enum", () => {
    expect(liveEventTypeValues).toContain("quarantine.changed");
    const descriptions = (types.split("  x-enum-descriptions:\n")[1] ?? "").split("\n  examples:")[0] ?? "";
    const lines = descriptions.split("\n").filter((line) => line.startsWith("    - "));
    expect(lines).toHaveLength(liveEventTypeValues.length);
    expect(lines[liveEventTypeValues.indexOf("quarantine.changed")]).toMatch(/P220.+resource `email`.+workspace's channel/);
  });

  it("names the held email as its resource, with no version, on the stream's example", () => {
    const event = read("schemas/live-event.yaml");
    expect(event).toMatch(/`email` on `quarantine\.changed`/);
    expect(event).toMatch(/on `quarantine\.changed`, as a held email has none/);
    expect(read("paths/events.yaml")).toMatch(/type: quarantine\.changed\n +resource_type: email\n +resource_id: [0-9a-f-]{36}\n +version: null\n/);
  });

  it("is written by release, delete and allow-sender", () => {
    for (const name of ["quarantine-release.yaml", "quarantine-email.yaml", "quarantine-allow-sender.yaml"]) {
      expect(read(`paths/${name}`)).toMatch(/live\s+event\s+`quarantine\.changed`/);
    }
  });
});

describe("allow-sender for authenticated senders only (P227)", () => {
  it("withholds allow_sender with its own code", () => {
    expect(withheldActionCodeValues).toContain("sender_not_authenticated");
    expect(unauthenticated.code).toBe("sender_not_authenticated");
    expect(read("examples/quarantine-details.yaml")).toMatch(/- action: allow_sender\n +code: sender_not_authenticated/);
  });

  it("refuses an unauthenticated sender with its own 409 problem", () => {
    const allow = read("paths/quarantine-allow-sender.yaml");
    expect(allow).toContain('"409": { $ref: ../responses-email-agent.yaml#/AllowSenderConflict }');
    expect(block(read("responses-email-agent.yaml"), "AllowSenderConflict")).toMatch(
      /type: \/problems\/sender-not-authenticated\n +title: .+\n +status: 409/,
    );
  });

  it("adds one address of at most 254 characters, never a domain", () => {
    const entry = block(read("schemas/quarantine-outcomes.yaml"), "AllowlistEntry");
    expect(entry).toMatch(/pattern:\n +type: string\n +minLength: 3\n +maxLength: 254\n/);
    expect(entry).toMatch(/never a domain \(P227\)/);
  });
});
describe("intake's other rules (batch 5.1)", () => {
  it("escapes every format and control character as a visible [U+XXXX] token, keeping a tab and a line feed in the body", () => {
    const item = block(read("schemas/quarantine-item.yaml"), "QuarantineItem").replace(/\s+/g, " ");
    expect(item).toContain("Every format character (Unicode category Cf, which includes the bidirectional controls");
    expect(item).toContain("the zero-width characters, U+061C, U+FEFF and the tag characters)");
    expect(item).toContain("control character, U+0000 to U+001F and U+007F to U+009F");
    expect(item).toMatch(/token `\[U\+XXXX\]`, its code point in upper-case hexadecimal with at least four digits/);
    expect(item).toContain("becomes `[U+E0049]`");
    expect(item).toMatch(/The one exception is a tab and a line feed in `body_text`/);
    expect(item).toMatch(/U\+2028, the paragraph separator U\+2029 and the variation selectors/);
    expect(item).toContain("The rest of the text is kept as it came");
  });

  it("refuses to release an email with a part that was never scanned, with its own 409 problem, and still lets it be deleted", () => {
    const responses = read("responses-email-agent.yaml");
    const release = block(responses, "QuarantineReleaseConflict");
    expect(read("paths/quarantine-release.yaml")).toContain('"409": { $ref: ../responses-email-agent.yaml#/QuarantineReleaseConflict }');
    expect(release).toMatch(/type: \/problems\/quarantine-not-scanned\n +title: Not scanned\n +status: 409\n +detail: .+/);
    expect(release).toMatch(/type: \/problems\/quarantine-infected\n/);
    expect(read("paths/quarantine-release.yaml")).toMatch(/answers 409 `\/problems\/quarantine-not-scanned`, and the email can still be\s+deleted/);
    expect(read("paths/quarantine-email.yaml")).toContain('"409": { $ref: ../responses-email-agent.yaml#/QuarantineDeleteConflict }');
    const remove = block(responses, "QuarantineDeleteConflict");
    expect(remove).not.toContain("quarantine-not-scanned");
    expect(remove).not.toContain("quarantine-infected");
  });

  it("withholds release from an email never scanned with its own code, and shows one in the examples", () => {
    const codes: readonly string[] = withheldActionCodeValues;
    expect(codes).toContain("quarantine_not_scanned");
    const example = block(read("examples/quarantine-details.yaml"), "QuarantineNotScanned");
    expect(example).toMatch(/reasons: \[scan_unavailable\]/);
    expect(example).toMatch(/verdict: not_checked/);
    expect(example).toMatch(/allowed_actions: \[delete\]/);
    expect(example).toMatch(/- action: release\n +code: quarantine_not_scanned/);
    expect(read("paths/quarantine-email.yaml")).toContain("#/QuarantineNotScanned");
  });

  it("shows the account statement as scanned, as it can be released", () => {
    const details = read("examples/quarantine-details.yaml");
    expect(block(details, "QuarantineAccountStatement")).toMatch(/verdict: allowed/);
    expect(block(details, "QuarantineAccountStatement")).not.toMatch(/verdict: not_checked/);
  });

  it("gives the whole file-rule set one version, carried by the ETag and checked by If-Match", () => {
    const rules = read("paths/file-rules.yaml");
    expect(rules).toMatch(/ETag:\n +description: The rule set's one version/);
    expect(rules).toContain("parameters.yaml#/IfMatch");
    expect(block(read("schemas/file-rules.yaml"), "FileRules")).toMatch(/one for every type together, not one per type/);
  });

  it("holds an email whose attachments could not be scanned under its own reason, after unknown_type", () => {
    const values: readonly string[] = holdReasonValues;
    expect(values.slice(-2)).toEqual(["unknown_type", "scan_unavailable"]);
    expect(block(read("schemas/hold-reason.yaml"), "HoldReason")).toMatch(/`scan_unavailable` means the virus scan could not run/);
  });

  it("shows a rule for each of the three types in the example of the replaced file rules", () => {
    const put = read("paths/file-rules.yaml").split(/\nput:\n/)[1] ?? "";
    for (const extension of [".xlsx", ".csv", ".zip"]) {
      expect(put).toContain(`extension: ${extension}`);
    }
  });

  it("files each upload under the workspace's upload source and judges its type from its content", () => {
    const upload = read("paths/files.yaml");
    expect(upload).toMatch(/workspace's\s+own upload source/);
    expect(upload).toMatch(/ignores the part's declared Content-Type and the file's extension/);
  });
});
// Tests the batch 5.1 contract: the internal mail hook, quarantine.changed, P227's refusal, escaping, file rules and uploads.
