import { expect, test } from "@playwright/test";

import {
  dayText,
  ENGINEER,
  getJson,
  kpiCsv,
  NORTH,
  signIn,
  upload,
} from "./live-kit";

type FileRead = {
  id: string;
  state: string;
  load_id: string | null;
  reason?: string;
};
type LoadRead = { state: string; run: { id: string; state: string } | null };
type Issues = { data: { cell_name: string }[] };

test("A1 D1 D2 E6 morning flow: a KPI file in, load, analysis, issues on D1 and the worklist", async ({
  page,
}) => {
  test.setTimeout(300000);
  await signIn(page, ENGINEER);
  const prefix = `E1M${Date.now().toString(36).toUpperCase()}`;
  const sent = await upload(page, `kpi_daily_${prefix}.csv`, kpiCsv(prefix));
  expect(sent.status(), await sent.text()).toBe(202);
  const file = ((await sent.json()) as { file: { id: string } }).file;

  let read: FileRead | null = null;
  await expect
    .poll(
      async () => {
        read = await getJson<FileRead>(
          page,
          `/workspaces/${NORTH}/files/${file.id}`,
        );
        return read.load_id ? read.state : `waiting at ${read.state}`;
      },
      {
        timeout: 120000,
        intervals: [3000],
        message: "the file never reached a load; ClamAV may not be scanning",
      },
    )
    .not.toMatch(/^waiting at/);
  const loadId = (read as unknown as FileRead).load_id;

  let runId = "";
  await expect
    .poll(
      async () => {
        const load = await getJson<LoadRead>(
          page,
          `/workspaces/${NORTH}/loads/${loadId}`,
        );
        runId = load.run?.id ?? "";
        return load.run?.state ?? load.state;
      },
      { timeout: 180000, intervals: [4000] },
    )
    .toBe("done");

  const day = dayText(1);
  const issues = await getJson<Issues>(
    page,
    `/workspaces/${NORTH}/issues?run_id=${runId}&limit=20`,
  );
  const flagged = issues.data.map((row) => row.cell_name);
  expect(flagged).toContain(`${prefix}_06`);

  await page.goto(`/w/${NORTH}/issues?day=${day}`);
  await expect(page.getByRole("heading", { name: "Worklist" })).toBeVisible();
  await expect(page.getByText(/^[1-9]\d* issues? ·/)).toBeVisible();
  await expect(page.getByRole("table").getByRole("row")).not.toHaveCount(1);
  await page.goto(`/w/${NORTH}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/Analysed \d/)).toBeVisible();
  await expect(page.getByText(/[1-9]\d* issues?/).first()).toBeVisible();
});

// Smoke flow: the morning path from an uploaded KPI file to its issues on the home screen and the worklist.
