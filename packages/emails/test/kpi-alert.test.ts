import { describe, expect, it } from "vitest";
import { kpiAlertTemplate } from "../emails/kpi-alert.tsx";
import { kpiAlertFixtures } from "../fixtures/kpi-alert.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";
import { inspectEmail } from "./kit/inspect-email.ts";

describeEmail("M5 KPI alert", kpiAlertTemplate, kpiAlertFixtures, { workspaceId: (props) => props.workspace.id });

const WS = kpiAlertFixtures.below.workspace.id;
const ANALYSIS = `https://app.cellscribe.example/w/${WS}/analyses/run-2026-11-17?group=grp-north-cluster`;
const PREFERENCES = `https://app.cellscribe.example/account/notification-preferences?workspace=${WS}`;

const BELOW_TEXT_START = `Sample Telecom

PSCell change success in North cluster fell below 70%

North cluster's PSCell change success was 66.8% on 17 Nov 2026, below the rule's limit of 70%.

Group: North cluster · 214 cells
KPI: PSCell change success
Value on 17 Nov 2026: 66.8%
Limit: Alert when it falls below 70%
Checked: 18 Nov 2026 · 06:45
Times in Asia/Riyadh · UTC+03:00

Open the analysis
Or copy this link into your browser:
${ANALYSIS}

CellScribe sends this alert once for each crossing. It comes again only after North cluster's PSCell change success is back at 70% or above, then falls below it.

You get this because your address is on the RAN optimisation list in North region.
Workspace: North region`;

describe("M5 KPI alert copy", () => {
  it("M5 renders the alert with its group, KPI, limit and value", async () => {
    const rendered = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.below);
    expect(rendered.subject).toBe("KPI alert · North cluster · PSCell change success 66.8%, below 70%");
    expect(rendered.preheader).toBe("Checked once the 17 Nov files loaded. Open the analysis for the group's issues.");
    expect(rendered.text.startsWith(BELOW_TEXT_START)).toBe(true);
    expect(rendered.text).toContain("Replies to this email aren't read.\nSent by CellScribe");
  });

  it("M5 renders each variant", async () => {
    const above = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.above);
    expect(above.subject).toBe("KPI alert · South cluster · Call drop rate 2.4%, above 2%");
    expect(above.text).toContain("Call drop rate in South cluster rose above 2%");
    expect(above.text).toContain("South cluster's call drop rate was 2.4% on 17 Nov 2026, above the rule's limit of 2%.");
    expect(above.text).toContain("Limit: Alert when it rises above 2%");
    expect(above.text).toContain("is back at 2% or below, then rises above it.");
    expect(above.text).toContain("on the Optimisation team list");
    const partial = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.partial);
    expect(partial.preheader).toBe("Partial data: 3 of 4 files loaded. Open the analysis for the group's issues.");
    expect(partial.text).toContain("Partial data. 3 of 4 files loaded for 17 Nov; the figure may change.");
    const worklist = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.worklistV1);
    expect(worklist.preheader).toBe("Checked once the 17 Nov files loaded. Open the worklist for the group's issues.");
    expect(worklist.text).toContain("Open the worklist");
    const noLogo = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.noLogo);
    expect(inspectEmail(noLogo.html).imageSources).toEqual([]);
    const notMember = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.notMember);
    expect(notMember.text).toContain("To stop these emails, ask a workspace admin of North region to change the list.");
    expect(notMember.text).not.toContain("Notification preferences");
  });

  it("M5 links carry the workspace ID and the group", async () => {
    const below = inspectEmail((await renderEmail(kpiAlertTemplate, kpiAlertFixtures.below)).html);
    expect(new Set(below.hrefs)).toEqual(new Set([ANALYSIS, PREFERENCES]));
    const worklist = inspectEmail((await renderEmail(kpiAlertTemplate, kpiAlertFixtures.worklistV1)).html);
    expect(worklist.hrefs).toContain(`https://app.cellscribe.example/w/${WS}/issues?group=grp-north-cluster&day=2026-11-17`);
    const notMember = inspectEmail((await renderEmail(kpiAlertTemplate, kpiAlertFixtures.notMember)).html);
    expect(new Set(notMember.hrefs)).toEqual(new Set([ANALYSIS]));
  });

  it("M5 shows no member's address and meets the email accessibility rules", async () => {
    const rendered = await renderEmail(kpiAlertTemplate, kpiAlertFixtures.below);
    expect(rendered.html).not.toMatch(/@example\.com|@operator\.example/);
    expect(rendered.html.match(/<h1/g)?.length).toBe(1);
    expect(rendered.html).toContain('lang="en"');
    expect(rendered.html).toContain('alt=""');
    expect(rendered.html).toMatch(/@media \(max-width: ?480px\)/);
  });
});
// M5 KPI alert tests: the shared email kit over every fixture, plus M5's exact copy, variants, links and accessibility.
