import { describe, expect, it } from "vitest";
import { scheduledReportTemplate } from "../emails/scheduled-report.tsx";
import { scheduledReportFixtures as fixtures } from "../fixtures/scheduled-report.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";

describeEmail("M4 scheduled report", scheduledReportTemplate, fixtures, { workspaceId: (props) => props.workspace.id });

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const REPORT_LINK = `https://app.cellscribe.example/w/${WS}/reports/019a8c5a-1b32-7c43-8d54-9e65af7b8c90`;
const PREFERENCES_LINK = `https://app.cellscribe.example/account/notification-preferences?workspace=${WS}`;

const DAILY_TEXT = `Sample Telecom

Daily KPI report for 17 Nov 2026

31 issues on 17 Nov: 4 critical, 11 major and 16 minor. The full report is attached as Excel and PDF.

Top issues, ranked by impact
1. NR_0412_2 · Critical
   PSCell change success 51.5% vs 74.5% normal
   4,812 failed · Likely cause: Transport · High · 82%
2. NR_0415_1 · Critical
   Downlink throughput 22 Mbps vs 58 Mbps normal
   4,130 users · Likely cause: Transport · High · 71%
3. NR_0412_1 · Critical
   PSCell change success 58.2% vs 75.1% normal
   3,940 failed · Likely cause: Transport · High · 79%
4. NR_0413_3 · Critical
   SgNB addition success 88.4% vs 97.6% normal
   2,615 failed · Likely cause: Transport · High · 76%
5. NR_0291_3 · Major
   Downlink throughput 38 Mbps vs 61 Mbps normal
   3,380 users · Likely cause: Capacity · Medium · 64%
Showing 5 of 31. The rest are in the attached report.

Period: 17 Nov 2026
Covers: All cells · all KPIs
Data health: 92 of 100 · 956 of 956 cells reported
Episodes: 2 network-wide, 32 cells
Notes: 9 approved · 6 pending review
Attached: Excel and PDF
Built: 18 Nov 2026 · 06:44
Times in Asia/Riyadh · UTC+03:00

Open the report
Or copy this link into your browser:
${REPORT_LINK}

Sent on the schedule Daily KPI report, every day at 07:00.

You get this because your address is on the Optimisation team list in North region.
Workspace: North region
Choose which emails you get in Notification preferences: ${PREFERENCES_LINK}
Replies to this email aren't read.
Sent by CellScribe`;

const render = (name: keyof typeof fixtures) => renderEmail(scheduledReportTemplate, fixtures[name]);

describe("M4 scheduled report copy", () => {
  it("M4 renders the daily report with its top issues and facts", async () => {
    const rendered = await render("daily");
    expect(rendered.subject).toBe("Daily KPI report · 17 Nov · North region");
    expect(rendered.preheader).toBe("31 issues, 4 of them critical. Data health 92 of 100. Excel and PDF attached.");
    expect(rendered.html).toContain("<title>Daily KPI report · 17 Nov · North region</title>");
  });

  it("M4 text part matches its HTML", async () => {
    expect((await render("daily")).text).toBe(DAILY_TEXT);
  });

  it("M4 renders each variant", async () => {
    const weekly = await render("weekly");
    expect(weekly.subject).toBe("Weekly KPI report · week 46 · North region");
    expect(weekly.preheader).toBe("74 issues, 9 of them critical. Data health 90 of 100. Excel attached.");
    expect(weekly.text).toContain("Weekly KPI report for 9 to 15 Nov 2026");
    expect(weekly.text).toContain("74 issues from 9 to 15 Nov: 9 critical, 25 major and 40 minor. The full report is attached as Excel.");
    expect(weekly.text).toContain("Period: 9 to 15 Nov 2026\nCovers: All cells · all KPIs\nData health: 90 of 100\n");
    expect(weekly.text).toContain("Sent on the schedule Weekly KPI report, every Monday at 07:00.");
    const monthly = await render("monthly");
    expect(monthly.subject).toBe("Monthly KPI report · October 2026 · North region");
    expect(monthly.preheader).toBe("62 issues, 7 of them critical. Data health 91 of 100. PDF attached.");
    expect(monthly.text).toContain("Monthly KPI report for October 2026");
    expect(monthly.text).toContain("62 issues in October 2026: 7 critical, 21 major and 34 minor. The full report is attached as PDF.");
    expect(monthly.text).toContain("Period: 1 to 31 Oct 2026");
    expect(monthly.text).toContain("Sent on the schedule Monthly KPI report, on the 1st of each month at 07:00.");
    const onDemand = await render("onDemand");
    expect(onDemand.subject).toBe("On-demand report · 11 to 17 Nov · North region");
    expect(onDemand.text).toContain("On-demand report for 11 to 17 Nov 2026");
    expect(onDemand.text).toContain("Covers: North cluster · all KPIs");
    expect(onDemand.text).toContain("Attached: Excel\n");
    expect(onDemand.text).toContain("Built on demand for 11 to 17 Nov 2026.");
    expect(onDemand.text).toContain("on the RAN optimisation list in North region.");
  });

  it("M4 renders the issue variants", async () => {
    const none = await render("noIssues");
    expect(none.preheader).toBe("No issues. Data health 92 of 100. Excel and PDF attached.");
    expect(none.text).toContain("No issues on 17 Nov. All 956 cells stayed within their normal range. The full report is attached as Excel and PDF.");
    expect(none.text).toContain("Episodes: None\nNotes: None written");
    expect(none.html).not.toContain("<h2");
    const few = await render("fewIssues");
    expect(few.text).toContain("3. NR_0412_1 · Critical");
    expect(few.text).not.toContain("Showing");
    expect((await render("notEnoughData")).text).toContain("1,204 drops · Likely cause: not enough data");
  });

  it("M4 renders the file, logo and footer variants", async () => {
    expect((await render("excelOnly")).text).toContain("attached as Excel.");
    expect((await render("pdfDark")).text).toContain("Attached: PDF, dark");
    const large = await render("tooLarge");
    expect(large.text).toContain("16 minor. The files are too large to attach. Download them from the report.");
    expect(large.text).toContain("Attached: Not attached: over 10 MB");
    const noLogo = await render("noLogo");
    expect(noLogo.html).not.toContain("<img");
    expect(noLogo.text.split("\n")[0]).toBe("Sample Telecom");
    expect((await render("daily")).html).toContain('src="cid:operator-logo"');
    const notMember = await render("notMember");
    expect(notMember.text).toContain("To stop these emails, ask a workspace admin of North region to change the list.");
    expect(notMember.text).not.toContain("Notification preferences");
  });

  it("M4 marks partial data", async () => {
    const day = await render("partialDay");
    expect(day.subject).toBe("Daily KPI report · 15 Nov · North region · partial data");
    expect(day.preheader).toBe("Partial data: 3 of 4 files loaded. 27 issues, 3 of them critical.");
    expect(day.text).toContain("Partial data. 3 of 4 files loaded for 15 Nov; the ranking may change.");
    expect(day.text).toContain("Data health: 84 of 100 · 717 of 956 cells reported · 3 of 4 files");
    const week = await render("partialWeek");
    expect(week.subject).toBe("Weekly KPI report · week 46 · North region · partial data");
    expect(week.text).toContain("Partial data. 2 of 7 days had missing files; the ranking may change.");
  });

  it("M4 links only to the report and J2", async () => {
    const rendered = await render("daily");
    const hrefs = [...rendered.html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(hrefs)).toEqual(new Set([REPORT_LINK, PREFERENCES_LINK]));
  });

  it("M4 shows no member's address", async () => {
    for (const name of ["daily", "notMember"] as const) {
      const rendered = await render(name);
      expect(rendered.html).not.toContain(fixtures[name].recipient.address);
      expect(rendered.text).not.toContain(fixtures[name].recipient.address);
    }
  });

  it("M4 meets the email accessibility rules and renders its narrow form", async () => {
    const rendered = await render("daily");
    expect(rendered.html).toContain('lang="en"');
    expect(rendered.html.match(/<h1/g)?.length).toBe(1);
    expect(rendered.html.match(/<h2/g)?.length).toBe(1);
    expect(rendered.html).toContain('alt=""');
    expect(rendered.html).toMatch(/@media \(max-width: ?480px\)/);
  });
});
// M4 scheduled report tests: the shared email kit over every fixture, plus M4's exact copy, variants, partial data and links.
