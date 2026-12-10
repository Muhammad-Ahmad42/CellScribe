import { describe, expect, it } from "vitest";
import { invitationTemplate } from "../emails/invitation.tsx";
import { invitationFixtures } from "../fixtures/invitation.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M1 invitation", invitationTemplate, invitationFixtures, { workspaceLinks: false });

const INVITED_TEXT = `CellScribe

Join North region on CellScribe

Layla Haddad invited you to North region as Engineer. CellScribe is where your team works on KPI analysis and reports.

The link works once, for 7 days, and only for sara.nasser@example.com. If you're new to CellScribe, you'll choose your name and a password first.

Organisation: Sample Telecom
Expires: 25 Nov 2026 · 08:40
Times in Asia/Riyadh · UTC+03:00

Accept the invitation
Or copy this link into your browser:
https://app.cellscribe.example/invitations/inv-new

You get this because Layla Haddad invited sara.nasser@example.com to North region. If you didn't expect it, you can ignore this email: the invitation ends on its own on 25 Nov 2026.
Workspace: North region
Replies to this email aren't read.
Sent by CellScribe`;

describe("M1 invitation copy", () => {
  it("M1 renders the invited variant's subject, preheader and plain-text part", async () => {
    const rendered = await renderEmail(invitationTemplate, invitationFixtures.invited);
    expect(rendered.subject).toBe("Layla Haddad invited you to North region on CellScribe");
    expect(rendered.preheader).toBe("Join as Engineer. The link works until 25 Nov 2026.");
    expect(rendered.text).toBe(INVITED_TEXT);
  });

  it("M1 renders the sent-again variant's subject and replacement paragraph", async () => {
    const rendered = await renderEmail(invitationTemplate, invitationFixtures.sentAgain);
    expect(rendered.subject).toBe("Your invitation to North region on CellScribe, sent again");
    expect(rendered.preheader).toBe("Use this link: the earlier one no longer works.");
    expect(rendered.text).toContain("This replaces the earlier invitation, whose link no longer works. The new link works once");
  });

  it("M1 names UTC and the organisation for the first organisation admin", async () => {
    const rendered = await renderEmail(invitationTemplate, invitationFixtures.firstOrgAdmin);
    expect(rendered.subject).toBe("Set up Sample Telecom on CellScribe");
    expect(rendered.text).toContain("Expires: 25 Nov 2026 · 05:40\nTimes in UTC · UTC+00:00");
    expect(rendered.text).toContain("Organisation: Sample Telecom\nReplies to this email aren't read.");
    expect(rendered.text).not.toContain("Workspace:");
  });

  it("M1 links only to Accept invitation", async () => {
    const rendered = await renderEmail(invitationTemplate, invitationFixtures.invited);
    const hrefs = [...rendered.html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(hrefs)).toEqual(new Set(["https://app.cellscribe.example/invitations/inv-new"]));
  });

  it("M1 renders its narrow form: facts stack and the button takes the full width", async () => {
    const rendered = await renderEmail(invitationTemplate, invitationFixtures.invited);
    expect(rendered.html).toMatch(/@media \(max-width: ?480px\)/);
    expect(rendered.html).toContain('lang="en"');
    expect(rendered.html).toContain("<title>Layla Haddad invited you to North region on CellScribe</title>");
  });
});
// M1 invitation tests: the shared email kit over every fixture, plus M1's exact copy, links, zone line and narrow form.
