import { describe, expect, it } from "vitest";
import { clarifyingQuestionTemplate } from "../emails/clarifying-question.tsx";
import { clarifyingQuestionFixtures } from "../fixtures/clarifying-question.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M7 clarifying question", clarifyingQuestionTemplate, clarifyingQuestionFixtures, { workspaceId: (props) => props.workspaceId, thread: true });

const DELIMITER = "-- ";

const NORTH_TEXT = `CellScribe isn't sure what you need from your email of 18 Nov 2026 · 07:50, so it has done nothing with it yet.

Do you want CellScribe to check the cells you name and reply with what it finds? If so, reply with the cells or cluster, the days and the KPIs, for example "check NR_0412_2, last 7 days".

Reply to this email to answer. If CellScribe still can't tell, or there's no answer by 19 Nov 2026 · 07:51, a person in North region picks it up.

Times in Asia/Riyadh · UTC+03:00

${DELIMITER}
Sent by CellScribe for North region.
You get this because you sent the email it asks about.`;

const render = (name: keyof typeof clarifyingQuestionFixtures) => renderEmail(clarifyingQuestionTemplate, clarifyingQuestionFixtures[name]);
const hrefs = (html: string): string[] => [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1] ?? "");

describe("M7 clarifying question copy", () => {
  it("M7 asks the sender in the same thread, in fixed words", async () => {
    const rendered = await render("northCluster");
    expect(rendered.subject).toBe("Re: Can you check the north cluster?");
    expect(rendered.preheader).toBeUndefined();
    expect(rendered.text).toBe(NORTH_TEXT);
  });

  it("M7 keeps the signature delimiter with its space, after the zone line", async () => {
    const rendered = await render("northCluster");
    expect(rendered.text).toContain("Times in Asia/Riyadh · UTC+03:00\n\n-- \nSent by CellScribe for North region.");
    expect(rendered.html).toContain(">-- <");
  });

  it("M7 asks between two types", async () => {
    const rendered = await render("twoTypes");
    expect(rendered.subject).toBe("Re: Week 46 figures");
    expect(rendered.text).toContain(
      "Do you want CellScribe to load the attached file as a KPI report and reply with the summary, or to pass your request for figures to a person in North region? Reply with the one you need.",
    );
  });

  it("M7 links to the run for a member only", async () => {
    expect(hrefs((await render("northCluster")).html)).toEqual([]);
    const member = await render("memberSender");
    expect(hrefs(member.html)).toEqual(["https://app.cellscribe.example/w/ws-north/email-agent/emails/eml-0750"]);
    expect(member.text).toContain(
      "a person in North region picks it up.\n\nSee what CellScribe did with your email: https://app.cellscribe.example/w/ws-north/email-agent/emails/eml-0750\n\nTimes in Asia/Riyadh",
    );
  });

  it("M7 drops the deadline when none is set", async () => {
    const rendered = await render("noDeadline");
    expect(rendered.text).toContain("Reply to this email to answer. If CellScribe still can't tell, a person in North region picks it up.\n\nTimes in");
  });

  it("M7 adds Re: once and escapes the inbound subject", async () => {
    const rendered = await renderEmail(clarifyingQuestionTemplate, { ...clarifyingQuestionFixtures.northCluster, originalSubject: "Re: <b>north</b> <script>x</script>" });
    expect(rendered.subject).toBe("Re: <b>north</b> <script>x</script>");
    expect(rendered.html).not.toMatch(/<script|<b>/i);
    expect(rendered.html).toContain("&lt;b&gt;north&lt;/b&gt;");
  });
});
// M7 clarifying question tests: the shared kit in its thread form, the exact words, the "-- " signature, the member link and no deadline.
