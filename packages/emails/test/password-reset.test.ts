import { describe, expect, it } from "vitest";
import { passwordResetTemplate } from "../emails/password-reset.tsx";
import { passwordResetFixtures } from "../fixtures/password-reset.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M3 password reset", passwordResetTemplate, passwordResetFixtures, { workspaceLinks: false });

const DEFAULT_TEXT = `CellScribe

Reset your password

We got a request to reset the password for muhammad.aziz@example.com. Open the link to choose a new one.

The link works once, for 60 minutes. When you save a new password, you're signed out of CellScribe everywhere else.

Set a new password
Or copy this link into your browser:
https://app.cellscribe.example/reset-password/reset-valid

You get this because a password reset was asked for this address on CellScribe. If you didn't ask, you can ignore this email: your password stays the same. CellScribe never asks for your password by email.
Replies to this email aren't read.
Sent by CellScribe`;

describe("M3 password reset copy", () => {
  it("M3 renders its copy", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    expect(rendered.subject).toBe("Reset your CellScribe password");
    expect(rendered.preheader).toBe("The link works once, for 60 minutes.");
    expect(rendered.html).toContain("<title>Reset your CellScribe password</title>");
    expect(rendered.html).toContain('lang="en"');
  });

  it("M3 has a plain-text part with the same words", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    expect(rendered.text).toBe(DEFAULT_TEXT);
  });

  it("M3 links only to Reset password", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    const hrefs = [...rendered.html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(hrefs)).toEqual(new Set(["https://app.cellscribe.example/reset-password/reset-valid"]));
  });

  it("M3 says the other sessions end", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    expect(rendered.text).toContain("you're signed out of CellScribe everywhere else");
  });

  it("M3 names no workspace and offers no preferences", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    expect(rendered.text).not.toContain("Workspace:");
    expect(rendered.text).not.toContain("Notification preferences");
  });

  it("M3 renders its narrow form", async () => {
    const rendered = await renderEmail(passwordResetTemplate, passwordResetFixtures.default);
    expect(rendered.html).toMatch(/@media \(max-width: ?480px\)/);
  });
});
// M3 password reset tests: the shared email kit over every fixture, plus M3's exact copy, single link, sessions line and narrow form.
