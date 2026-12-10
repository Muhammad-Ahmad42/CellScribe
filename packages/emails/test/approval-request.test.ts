import { describe, expect, it } from "vitest";
import { approvalRequestTemplate } from "../emails/approval-request.tsx";
import { approvalRequestFixtures } from "../fixtures/approval-request.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";
import { inspectEmail } from "./kit/inspect-email.ts";

describeEmail("M8 approval request", approvalRequestTemplate, approvalRequestFixtures, { workspaceId: (props) => props.workspace.id });

const NOTE_BODY = `Sample Telecom

A note waits for your approval

CellScribe wrote a note on NR_0412_2 and checked every figure in it against the source rows. Approved notes go into tomorrow's report and the cell's history.

Approve or reject it in CellScribe. If someone else decides first, the link shows their decision.

Issue: NR_0412_2 · PSCell change success fell to 51.5%
Severity: Critical
Impact: 4,812 failed of 9,930 attempts
Number check: 5 of 5 figures match
Why it waits: Notes on critical issues: the assigned reviewer approves
Waiting since: 18 Nov 2026 · 06:40
Expires: 19 Nov 2026 · 06:40
Times in Asia/Riyadh · UTC+03:00

Review the note
Or copy this link into your browser:`;

const render = (name: keyof typeof approvalRequestFixtures) => renderEmail(approvalRequestTemplate, approvalRequestFixtures[name]);

describe("M8 approval request copy", () => {
  it("M8 renders each item type with matching HTML and text parts", async () => {
    const note = await render("noteNr04122");
    expect(note.subject).toBe("A note on NR_0412_2 waits for your approval");
    expect(note.preheader).toBe("Notes on critical issues: the assigned reviewer approves · waiting since 06:40");
    expect(note.text.startsWith(NOTE_BODY)).toBe(true);
    expect(note.text).toContain("You get this because your role approves notes in North region.\nWorkspace: North region");
    expect((await render("replyHeld")).subject).toBe("A reply to NOC shift lead waits for your approval");
    expect((await render("complaintRiverside")).text).toContain("Sam Example sent a reply to a customer complaint for approval.");
    expect((await render("reportHeld")).text).toContain("Nothing goes to the Optimisation team until it is approved.");
    const list = await render("listChange");
    expect(list.subject).toBe("A change to RAN optimisation waits for your approval");
    expect(list.text).toContain("Adds: 1 · Hina Example\nRemoves: 1 · Bilal Ahmed");
    expect(list.text).toContain("You get this because you're a workspace admin in North region.");
    expect((await render("ticketRingR12")).text).not.toContain("Expires:");
  });

  it("M8 renders the reminder and the digest", async () => {
    const reminder = await render("noteReminder");
    expect(reminder.subject).toBe("Reminder: a note on NR_0412_2 waits for your approval");
    expect(reminder.preheader).toBe("Waiting 2 h · Notes on critical issues: the assigned reviewer approves");
    expect(reminder.text).toContain("A note still waits for your approval\n\nIt has waited 2 hours. CellScribe wrote a note");
    const digest = await render("notesDigest");
    expect(digest.subject).toBe("6 items wait for your approval");
    expect(digest.preheader).toBe("6 notes · waiting since 06:40");
    expect(digest.text).toContain("Number check: 3 of 4 figures match · 1 figure held back");
    expect(digest.text).toContain("You get this because you're named to approve notes in North region.");
  });

  it("M8 links to the item's own page", async () => {
    const workspace = approvalRequestFixtures.noteNr04122.workspace.id;
    const expected: Record<string, RegExp> = {
      noteNr04122: /\/issues\//,
      replyHeld: /\/email-agent\/replies\//,
      reportHeld: /\/reports\//,
      listChange: /\/settings\/recipient-lists\?change=/,
      packWeek46: /\/compliance-packs\?pack=/,
      ticketRingR12: /\/email-agent\/emails\//,
      changeDraftNr02913: /\/change-proposals\//,
    };
    for (const [name, route] of Object.entries(expected)) {
      const { hrefs } = inspectEmail((await render(name as keyof typeof approvalRequestFixtures)).html);
      const pages = hrefs.filter((href) => !href.includes("notification-preferences"));
      expect(new Set(pages).size, name).toBe(1);
      expect(pages[0], name).toMatch(new RegExp(`/w/${workspace}${route.source}`));
    }
    const digest = inspectEmail((await render("notesDigest")).html).hrefs;
    expect(digest).toContain(`https://app.cellscribe.example/w/${workspace}/approvals`);
    expect(digest.every((href) => !/approve|reject|decide/i.test(href.replace("/approvals", "")))).toBe(true);
  });

  it("M8 names the zone and never shows a member's address", async () => {
    for (const props of Object.values(approvalRequestFixtures)) {
      const { text } = await renderEmail(approvalRequestTemplate, props);
      expect(text).toContain("Times in Asia/Riyadh · UTC+03:00");
      expect(text).not.toMatch(/@example\.com/);
    }
  });

  it("M8 reads with images blocked", async () => {
    const parts = inspectEmail((await render("noteNr04122")).html);
    expect(parts.brandName).toBe("Sample Telecom");
    expect(parts.imageSources).toEqual(["cid:operator-logo"]);
    expect((await render("noLogo")).html).not.toContain("<img");
  });
});
// M8 approval request tests: the shared kit over every fixture, plus its copy, reminder, digest, links and addresses.
