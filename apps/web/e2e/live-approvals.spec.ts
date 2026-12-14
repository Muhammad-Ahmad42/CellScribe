import { expect, test } from "@playwright/test";

import { getJson, MANAGER, NORTH, signIn } from "./live-kit";

type Waiting = { data: { id: string; title: string; status: string }[] };

const waiting = (page: Parameters<typeof signIn>[0]) =>
  getJson<Waiting>(
    page,
    `/workspaces/${NORTH}/approvals?view=waiting_for_you&limit=50`,
  );

test("E7 approvals: a pending item is approved by an approver and leaves the waiting list", async ({
  page,
}) => {
  await signIn(page, MANAGER);
  const before = await waiting(page);
  expect(
    before.data.length,
    "nothing is waiting for the manager",
  ).toBeGreaterThan(0);
  const target = before.data[0];
  if (!target) throw new Error("nothing is waiting for the manager");

  await page.goto(`/w/${NORTH}/approvals`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const approve = page.getByRole("button", { name: /^Approve / }).first();
  await expect(approve).toBeVisible();
  await approve.click();
  await expect(page.getByText(/Note approved/).first()).toBeVisible();

  await expect
    .poll(async () => (await waiting(page)).data.map((each) => each.id), {
      timeout: 30000,
    })
    .not.toContain(target.id);
  const decided = await getJson<Waiting>(
    page,
    `/workspaces/${NORTH}/approvals?view=decided_today&limit=50`,
  );
  expect(decided.data.map((each) => each.id)).toContain(target.id);
});

// Smoke flow: a manager approves a pending note on E7 and it moves to decided today.
