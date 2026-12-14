import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quarantineNoticeTemplate } from "../emails/quarantine-notice.tsx";
import { quarantineContentMarkers, quarantineNoticeFixtures } from "../fixtures/quarantine-notice.ts";
import { messages } from "../src/messages.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";
import { inspectEmail } from "./kit/inspect-email.ts";

describeEmail("M9 quarantine notice", quarantineNoticeTemplate, quarantineNoticeFixtures, { workspaceId: (props) => props.workspace.id });

const WORKSPACE = quarantineNoticeFixtures.held.workspace.id;
const LIST = `https://app.cellscribe.example/w/${WORKSPACE}/email-agent/quarantine`;

const HELD_BODY = `Sample Telecom

An email was held in quarantine

An email sent to North region's mailbox failed a check, so CellScribe held it before any model read it. No tools have run on it.

The sender isn't on the allowlist.

Its text isn't shown here. Open it in Quarantine to see it masked, with every check.

From: oss-scheduler@example.net
Received: 18 Nov 2026 · 06:05
Why it's held: Sender not on the allowlist
Attachments: 1
Held: At the gate
Times in Asia/Riyadh · UTC+03:00

Review the email
Or copy this link into your browser:`;

const DIGEST_BODY = `3 more emails were held in quarantine

Since the last notice at 06:05, CellScribe held 3 more emails sent to North region's mailbox. No tools have run on them.

Quarantine emails come at most once an hour, so this one gathers the rest. Their text isn't shown here.`;

const render = (name: keyof typeof quarantineNoticeFixtures) => renderEmail(quarantineNoticeTemplate, quarantineNoticeFixtures[name]);

describe("M9 quarantine notice copy", () => {
  it("M9 renders each variant's copy", async () => {
    const held = await render("held");
    expect(held.subject).toBe("An email was held in quarantine · North region");
    expect(held.preheader).toBe("Sender not on the allowlist · 06:05 · No tools have run on it.");
    expect(held.text.startsWith(HELD_BODY)).toBe(true);
    expect(held.text).toContain("You get this because you're a workspace admin in North region.\nWorkspace: North region");
    const sorting = await render("sorting");
    expect(sorting.preheader).toBe("No known email type · 08:22 · No tools have run on it.");
    expect(sorting.text).toContain("passed the gate, but CellScribe couldn't tell what kind of email it is, so it's held.");
    expect(sorting.text).toContain("Attachments: None\nHeld: After sorting");
    const digest = await render("digest");
    expect(digest.subject).toBe("3 more emails were held in quarantine · North region");
    expect(digest.preheader).toBe("Held between 06:05 and 07:05 · No tools have run on them.");
    expect(digest.text).toContain(DIGEST_BODY);
    expect(digest.text).toContain("07:02: planning@example.com · Attachment type not allowed\n06:40: field.team@example.com · Attachment too large");
    expect((await render("digestWithInfected")).text).toContain("1 of them has an infected attachment. CellScribe won't release those.");
    const flood = await render("flood");
    expect(flood.text).toContain("46 more emails were held in quarantine");
    expect(flood.text).toContain("And 36 more in Quarantine.");
    expect(inspectEmail(flood.html).facts.filter((fact) => fact.includes("noc-alerts@example.com"))).toHaveLength(10);
  });

  it("M9 names an infected attachment and a failed check", async () => {
    const infected = await render("infected");
    expect(infected.subject).toBe("An email with an infected attachment was held · North region");
    expect(infected.preheader).toBe("Infected attachment · 07:30 · CellScribe won't release it.");
    expect(infected.text).toContain("Critical: Infected attachment. CellScribe doesn't release an email with an infected attachment.");
    expect(infected.text).toContain("Attachments: 1 · 1 infected");
    const failed = await render("authenticationFailed");
    expect(failed.text).toContain("Warning: Authentication failed. The sender may not be who they claim.");
    expect(failed.text).toContain("From, not verified: accounts@example.org");
    expect(failed.text).toContain("Why it's held: Authentication failed · Sender not on the allowlist");
  });

  it("M9 says an attachment was not scanned, with the words of F7", async () => {
    const unscanned = await render("notScanned");
    expect(unscanned.subject).toBe("An email was held in quarantine · North region");
    expect(unscanned.preheader).toBe("Not scanned · 06:52 · No tools have run on it.");
    expect(unscanned.text).toContain("The virus scan couldn't run on an attachment for a day.");
    expect(unscanned.text).toContain("Why it's held: Not scanned");
    expect(unscanned.text).toContain("Attachments: 1\nHeld: At the gate");
    const digest = quarantineNoticeFixtures.digest;
    const mixed = await renderEmail(quarantineNoticeTemplate, { ...digest, digest: { ...digest.digest, byReason: [{ reason: "scan_unavailable", count: 2 }], latest: [{ receivedAt: "2026-11-18T03:52:00Z", fromAddress: "r.engineer@example.com", reason: "scan_unavailable" }] } });
    expect(mixed.text).toContain("Not scanned: 2");
    expect(mixed.text).toContain("06:52: r.engineer@example.com · Not scanned");
  });

  it("M9 words exactly the hold reasons the contract names", () => {
    const contract = readFileSync(new URL("../../contracts/openapi/schemas/hold-reason.yaml", import.meta.url), "utf8");
    const listed = contract.split("enum:")[1]?.split("examples:")[0]?.match(/^ {4}- (\w+)$/gm)?.map((line) => line.slice(6)) ?? [];
    expect(listed).toHaveLength(10);
    expect(Object.keys(messages.quarantineNotice.reasons)).toEqual(listed);
  });

  it("M9 links only to Quarantine and Notification preferences", async () => {
    const preferences = `https://app.cellscribe.example/account/notification-preferences?workspace=${WORKSPACE}`;
    const notice = inspectEmail((await render("held")).html).hrefs;
    expect(new Set(notice)).toEqual(new Set([`${LIST}?email=019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a08`, preferences]));
    const digest = inspectEmail((await render("digest")).html).hrefs;
    expect(new Set(digest)).toEqual(new Set([LIST, preferences]));
  });

  it("M9 never shows a held email's content", async () => {
    const rendered = await render("contentMarkers");
    for (const marker of quarantineContentMarkers) {
      expect(rendered.html).not.toContain(marker);
      expect(rendered.text).not.toContain(marker);
    }
  });

  it("M9 names the zone of its times", async () => {
    const { text } = await render("held");
    expect(text.match(/Times in Asia\/Riyadh · UTC\+03:00/g)).toHaveLength(1);
  });
});
// M9 quarantine notice tests: the shared kit over every fixture, plus its copy, notices, links, zone and no held content.
