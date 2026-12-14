import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";

import {
  apiHeaders,
  dayText,
  ENGINEER,
  getJson,
  MAILPIT,
  NORTH,
  signIn,
} from "./live-kit";

type Created = { report: { id: string } };
type ReportRead = { status: string; failure: { reason: string } | null };
type Mailbox = { messages: { Subject: string; To: { Address: string }[] }[] };

test("G1 G2 report delivery: a daily report is produced and delivered to Mailpit", async ({
  page,
  request,
}) => {
  await signIn(page, ENGINEER);
  const headers = () => apiHeaders({ "Idempotency-Key": randomUUID() });
  const made = await page.request.post(
    `/api/v1/workspaces/${NORTH}/recipient-lists`,
    {
      headers: headers(),
      data: {
        name: `E1 smoke ${randomUUID().slice(0, 6)}`,
        audience: "internal",
        members: [{ address: ENGINEER, name: "Layla Haddad" }],
      },
    },
  );
  expect(made.status(), await made.text()).toBe(201);
  const list = (await made.json()) as { id: string };

  const day = dayText(1);
  const sent = await page.request.post(`/api/v1/workspaces/${NORTH}/reports`, {
    headers: headers(),
    data: {
      period: { from: day, to: day },
      cells: { kind: "all" },
      kpi_slots: null,
      recipient_list_id: list.id,
      formats: ["pdf"],
      pdf_theme: "light",
      schedule: null,
    },
  });
  expect(sent.status(), await sent.text()).toBe(202);
  const report = ((await sent.json()) as Created).report.id;

  await expect
    .poll(
      async () =>
        (
          await getJson<ReportRead>(
            page,
            `/workspaces/${NORTH}/reports/${report}`,
          )
        ).status,
      {
        timeout: 120000,
        intervals: [3000],
      },
    )
    .toBe("sent");

  await page.goto(`/w/${NORTH}/reports/${report}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const inbox = await request.get(`${MAILPIT}/api/v1/messages`);
  const mail = ((await inbox.json()) as Mailbox).messages.find((each) =>
    each.To.some((to) => to.Address === ENGINEER),
  );
  expect(mail?.Subject).toContain("KPI report");
});

// Smoke flow: a report made for a recipient list is built, sent and found in Mailpit.
