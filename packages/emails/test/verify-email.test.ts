import { describe, expect, it } from "vitest";
import { verifyEmailTemplate } from "../emails/verify-email.tsx";
import { verifyEmailFixtures } from "../fixtures/verify-email.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M2 verify email", verifyEmailTemplate, verifyEmailFixtures, { workspaceLinks: false });

const DEFAULT_TEXT = `CellScribe

Confirm your email

Confirm that sara.nasser@example.com is your address to finish signing in to CellScribe.

The link works once, for 24 hours. If it has expired, sign in to get a new one.

Confirm your email
Or copy this link into your browser:
https://app.cellscribe.example/verify-email?token=verify-valid

You get this because this address was used to sign in to CellScribe or to accept an invitation. If that wasn't you, you can ignore this email: nothing changes unless the link is opened.
Replies to this email aren't read.
Sent by CellScribe`;

describe("M2 verify email copy", () => {
  it("M2 renders its copy", async () => {
    const rendered = await renderEmail(verifyEmailTemplate, verifyEmailFixtures.default);
    expect(rendered.subject).toBe("Confirm your email for CellScribe");
    expect(rendered.preheader).toBe("The link works once, for 24 hours.");
    expect(rendered.html).toContain("<title>Confirm your email for CellScribe</title>");
    expect(rendered.html).toContain('lang="en"');
  });

  it("M2 has a plain-text part with the same words", async () => {
    const rendered = await renderEmail(verifyEmailTemplate, verifyEmailFixtures.default);
    expect(rendered.text).toBe(DEFAULT_TEXT);
  });

  it("M2 links only to Verify email", async () => {
    const rendered = await renderEmail(verifyEmailTemplate, verifyEmailFixtures.default);
    const hrefs = [...rendered.html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(hrefs)).toEqual(new Set(["https://app.cellscribe.example/verify-email?token=verify-valid"]));
  });

  it("M2 names no workspace and offers no preferences", async () => {
    const rendered = await renderEmail(verifyEmailTemplate, verifyEmailFixtures.default);
    expect(rendered.text).not.toContain("Workspace:");
    expect(rendered.text).not.toContain("Notification preferences");
  });

  it("M2 renders its narrow form", async () => {
    const rendered = await renderEmail(verifyEmailTemplate, verifyEmailFixtures.default);
    expect(rendered.html).toMatch(/@media \(max-width: ?480px\)/);
  });
});
// M2 verify email tests: the shared email kit over every fixture, plus M2's exact copy, single link and narrow form.
