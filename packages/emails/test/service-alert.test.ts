import { describe, expect, it } from "vitest";
import { serviceAlertTemplate, type ServiceAlertEmailProps } from "../emails/service-alert.tsx";
import { serviceAlertFixtures } from "../fixtures/service-alert.ts";
import { renderEmail } from "../src/render-email.tsx";
import { describeEmail } from "./kit/describe-email.ts";
import { inspectEmail } from "./kit/inspect-email.ts";

const scopeId = (props: ServiceAlertEmailProps): string => props.workspace?.id ?? props.organisation.id;

describeEmail("M10 service alert", serviceAlertTemplate, serviceAlertFixtures, { workspaceId: scopeId });

const WS = serviceAlertFixtures.reportLate.href.split("/")[4] ?? "";
const render = (props: ServiceAlertEmailProps) => renderEmail(serviceAlertTemplate, props);

const REPORT_LATE_TEXT = `Sample Telecom

The daily report is 30 minutes late

Today's file from OSS daily KPI report usually arrives by 06:00 and hasn't come yet. Check the OSS schedule and the mailbox.

The analysis starts when the file arrives.

Source: OSS daily KPI report
Usual time: 06:00
Alert after: 06:30
Last file: 17 Nov 2026 · 06:12
Mailbox: kpi-reports@mail.cellscribe.example
Times in Asia/Riyadh · UTC+03:00

Open service health
Or copy this link into your browser:
https://app.cellscribe.example/w/${WS}/settings/service-health

You get this because you're a workspace admin in North region. Service alerts stay on for workspace admins.
Workspace: North region
Replies to this email aren't read.
Sent by CellScribe`;

describe("M10 service alert copy", () => {
  it("M10 renders each kind of service alert", async () => {
    const late = await render(serviceAlertFixtures.reportLate);
    expect(late.subject).toBe("The daily report is late · North region");
    expect(late.preheader).toBe("Nothing from OSS daily KPI report yet. It usually arrives by 06:00.");
    expect(late.text).toBe(REPORT_LATE_TEXT);
    const health = await render(serviceAlertFixtures.healthLow);
    expect(health.preheader).toBe("17 Nov scored 74 of 100, against your threshold of 80.");
    expect(health.text).toContain("Data health for 17 Nov is 74, below your threshold of 80");
    expect(health.text).toContain("Threshold: 80, set in Workspace settings\nChecked: 18 Nov 2026 · 06:20");
    const file = await render(serviceAlertFixtures.parseFailedFile);
    expect(file.preheader).toBe("KPI_NR_17Nov.xlsx: no column is mapped to the cell name.");
    expect(file.text).toContain("No column is mapped to the cell name. Fix the column mapping, then replace the file.");
    expect(file.text).toContain("Reason: No column is mapped to the cell name.");
    const spend = await render(serviceAlertFixtures.overBudget);
    expect(spend.preheader).toBe("USD 5.62 of USD 5.00 so far today. Non-urgent AI jobs are held until 00:00.");
    expect(spend.text).toContain("North region has spent USD 5.62 of its USD 5.00 daily budget. Non-urgent AI jobs are held until 00:00, when the budget resets.");
    expect(spend.text).toContain("Passed at: 18 Nov 2026 · 08:12\nBudget resets: 19 Nov 2026 · 00:00");
    const engineer = await render(serviceAlertFixtures.deviceSilentEngineer);
    expect(engineer.subject).toBe("Your phone hasn't reached CellScribe for 3 days · North region");
    expect(engineer.text).toContain("Your Pixel 8 last reached CellScribe on 15 Nov 2026 · 08:20.");
    expect(engineer.text).not.toContain("Owner:");
    const admin = await render(serviceAlertFixtures.deviceSilentAdmin);
    expect(admin.preheader).toBe("Usman Example's Pixel 8 last reached CellScribe on 15 Nov · 08:20.");
    expect(admin.text).toContain("Phone: Pixel 8 · Android 14 · app 1.2.0\nLast seen: 15 Nov 2026 · 08:20");
  });

  it("M10 lists the first rejected rows", async () => {
    const rendered = await render(serviceAlertFixtures.parseFailedRows);
    expect(rendered.preheader).toBe("KPI_NR_17Nov.xlsx: 214 rows were rejected, so no analysis runs on it.");
    expect(rendered.text).toContain("Rejected rows: 214\nRow 12: Cell name: The cell isn't in this workspace's cell list");
    expect(rendered.text).toContain("Row 1,204: Date: The date is outside the file's period");
    expect(inspectEmail(rendered.html).facts.filter((fact) => fact.startsWith("Row "))).toHaveLength(5);
    expect(rendered.text).toContain("And 209 more rows. Data health lists them all.\nTimes in Asia/Riyadh · UTC+03:00");
  });

  it("M10 brands workspace alerts with the operator", async () => {
    const licence = await render(serviceAlertFixtures.licenceExpiring);
    expect(licence.subject).toBe("Your licence expires on 10 Dec 2026 · Sample Telecom");
    expect(licence.text.split("\n")[0]).toBe("CellScribe");
    expect(licence.text).toContain("Read-only from: 9 Jan 2027\nDates in UTC");
    expect(licence.text).toContain("CellScribe keeps working for a 30-day grace period");
    expect(inspectEmail(licence.html).imageSources).toEqual(["cid:cellscribe-logo"]);
    expect(inspectEmail((await render(serviceAlertFixtures.reportLate)).html).imageSources).toEqual(["cid:operator-logo"]);
    expect(inspectEmail((await render(serviceAlertFixtures.noLogo)).html).imageSources).toEqual([]);
  });

  it("M10 shows the right footer for each audience", async () => {
    const licence = await render(serviceAlertFixtures.licenceExpiring);
    expect(licence.text).toContain("You get this because you're an organisation admin of Sample Telecom. Licence alerts stay on for organisation admins.\nOrganisation: Sample Telecom");
    const engineer = await render(serviceAlertFixtures.deviceSilentEngineer);
    expect(engineer.text).toContain("You get this because this phone is enrolled to you in North region.\nWorkspace: North region");
    for (const props of Object.values(serviceAlertFixtures)) expect((await render(props)).text).not.toContain("Notification preferences");
  });

  it("M10 links open the page each kind names", async () => {
    const hrefs = async (props: ServiceAlertEmailProps) => new Set(inspectEmail((await render(props)).html).hrefs);
    expect(await hrefs(serviceAlertFixtures.healthLow)).toEqual(new Set([`https://app.cellscribe.example/w/${WS}/analyses/loads/load-below-threshold`]));
    expect(await hrefs(serviceAlertFixtures.licenceExpiring)).toEqual(new Set(["https://app.cellscribe.example/org/org-sample-telecom/licence"]));
    expect(await hrefs(serviceAlertFixtures.deviceSilentAdmin)).toEqual(new Set([`https://app.cellscribe.example/w/${WS}/settings/devices`]));
  });

  it("M10 shows no member's address and meets the email accessibility rules", async () => {
    for (const props of Object.values(serviceAlertFixtures)) {
      const { html } = await render(props);
      expect(html).not.toMatch(/@example\.com/);
      expect(html.match(/<h1/g)?.length).toBe(1);
      expect(html).toContain('lang="en"');
    }
  });
});
// M10 service alert tests: the shared email kit over every fixture, plus each kind's copy, rows, branding, footers and links.
