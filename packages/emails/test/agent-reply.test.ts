import { describe, expect, it } from "vitest";
import { agentReplyTemplate } from "../emails/agent-reply.tsx";
import { agentReplyFixtures } from "../fixtures/agent-reply.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M6 agent reply", agentReplyTemplate, agentReplyFixtures, { workspaceId: (props) => props.workspaceId, thread: true });

const DELIMITER = "-- ";

const DAILY_TEXT = `Summary
- NR_0412_2: PSCell change success fell to 51.5% against a normal of 74.5%, with 4,812 failed of 9,930 attempts. Likely cause: Transport (High · 82%).
- Network-wide: Transport drop · R-12 on 23 cells on 8 sites, open since 16 Nov; RRC setup dip · Central on 9 cells on 4 sites on 17 Nov.
- Since 16 Nov: RRC setup dip · Central is new; Transport drop · R-12 is still open.

Top issues, ranked by users or attempts affected
1. NR_0412_2 | PSCell change success 51.5% | 4,812 failed | Likely cause: Transport (82%) | Action: Check the X2 transport link shared by episode R-12 | Note pending review
2. NR_0415_1 | Downlink throughput 22 Mbps | 4,130 users | Likely cause: Transport (71%) | Action: Check the X2 transport link shared by episode R-12 | Note pending review
3. NR_0412_1 | PSCell change success 58.2% | 3,940 failed | Likely cause: Transport (79%) | Action: Check the X2 transport link shared by episode R-12
4. NR_0413_3 | SgNB addition success 88.4% | 2,615 failed | Likely cause: Transport (76%) | Action: Check the X2 transport link shared by episode R-12

Data health: 956 of 956 cells reported
Data used: Daily KPI files, 17 Nov · each cell's normal
Not checked: Busy hour: no hourly data in these files
Analysis results: https://app.cellscribe.example/w/ws-north/analyses/run-1117 | Full report attached

${DELIMITER}
Sent by CellScribe for North region.
You get this because you're on the Optimisation team list.`;

const render = (name: keyof typeof agentReplyFixtures) => renderEmail(agentReplyTemplate, agentReplyFixtures[name]);
const hrefs = (html: string): string[] => [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1] ?? "");

describe("M6 agent reply copy", () => {
  it("M6 follows the reply format for the daily report", async () => {
    const rendered = await render("dailyReport");
    expect(rendered.subject).toBe("Re: Daily KPI report, North region | 4 critical cells, 2 network-wide episodes");
    expect(rendered.preheader).toBeUndefined();
    expect(rendered.text).toBe(DAILY_TEXT);
  });

  it("M6 starts its text part with the reply's own text", async () => {
    for (const name of Object.keys(agentReplyFixtures) as (keyof typeof agentReplyFixtures)[]) {
      const rendered = await render(name);
      expect(rendered.text.startsWith("CellScribe")).toBe(false);
    }
    expect((await render("complaintHarbourRoad")).text.startsWith("Hello,\n\nWe checked the network")).toBe(true);
  });

  it("M6 keeps the signature delimiter with its space in both parts", async () => {
    const rendered = await render("complaintHarbourRoad");
    expect(rendered.text).toContain(
      "Kind regards,\nNorth region network operations\n\nDetails in CellScribe: https://app.cellscribe.example/w/ws-north/email-agent/complaints?complaint=cmp-harbour-road\n\n-- \nSent by CellScribe for North region.\nYou get this because you sent the email it answers.",
    );
    expect(rendered.text.split("\n")).toContain("-- ");
    expect(rendered.html).toContain(">-- <");
  });

  it("M6 marks partial data in the subject, the first line and data health", async () => {
    const rendered = await render("dailyReportPartial");
    expect(rendered.subject).toBe("Re: Daily KPI report, North region | 4 critical cells, 2 network-wide episodes | partial data");
    expect(rendered.text.startsWith("Partial data: 3 of 4 files loaded for 17 Nov.\n\nSummary\n")).toBe(true);
    expect(rendered.text).toContain("Data health: 717 of 956 cells reported; missing cells listed in the report");
  });

  it("M6 falls back to the computed facts after a failed number check", async () => {
    const rendered = await render("dailyReportFallback");
    expect(rendered.text).toContain(
      "Summary\nThe written summary didn't pass the number check, so here are the facts as computed.\nCritical cells: 4\nNetwork-wide episodes: 2\nNR_0412_2, PSCell change success: 51.5% (normal 74.5%)",
    );
  });

  it("M6 sends the analysis chart inside the message with its figures in words", async () => {
    const rendered = await render("analysisRequest");
    expect(rendered.subject).toBe("Re: NR_0412_2: why did PSCell change success drop?");
    expect(rendered.html).toMatch(/<img alt="PSCell change success on NR_0412_2[^"]*" src="cid:analysis-chart"/);
    expect(rendered.text).toContain("Chart: PSCell change success on NR_0412_2, 4 to 17 Nov");
    expect(rendered.text).toContain("Likely cause: Transport · X2 link degraded (High · 82%)\nAction: Check the X2 transport link shared by episode R-12");
  });

  it("M6 carries only the approved text on an external reply", async () => {
    const rendered = await render("regulatorDesk");
    expect(hrefs(rendered.html)).toEqual([]);
    expect(rendered.text).not.toContain("CellScribe");
    expect(rendered.text).not.toContain("-- ");
    expect(rendered.text.endsWith("Kind regards,\nNorth region network operations")).toBe(true);
  });

  it("M6 adds Re: once and never doubles it", async () => {
    const rendered = await renderEmail(agentReplyTemplate, { ...agentReplyFixtures.complaintHarbourRoad, subject: "RE: Fwd: Complaint" });
    expect(rendered.subject).toBe("RE: Fwd: Complaint");
  });

  it("M6 never renders HTML from the draft", async () => {
    const rendered = await render("unsafeDraft");
    expect(rendered.html).not.toMatch(/<script|<b>|<img src="?x/i);
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.html).toContain("&lt;b&gt;details&lt;/b&gt;");
    expect(rendered.html).toContain("&lt;b&gt;urgent&lt;/b&gt;");
    expect(rendered.text).toContain('Hello <script>alert("x")</script>, see for <b>details</b>.');
    expect(rendered.text).toContain("Update <b>now</b>");
    for (const part of [rendered.html, rendered.text]) {
      expect(part).not.toContain("outside.example");
      expect(part).not.toContain("Click here");
    }
    expect(hrefs(rendered.html)).toEqual(["https://app.cellscribe.example/w/ws-north/email-agent/complaints?complaint=cmp-unsafe"]);
  });
});
// M6 agent reply tests: the kit in thread form, the reply format, the "-- " signature, partial, fallback, chart and escaping.
