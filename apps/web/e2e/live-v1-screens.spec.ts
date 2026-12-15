import { mkdirSync, writeFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { getJson, ENGINEER, MANAGER, NORTH, ORG, signIn } from "./live-kit";

type Row = { id: string };
type Page1 = { data: Row[] };

const W = `/w/${NORTH}`;
const SCREENS: [string, string, string][] = [
  ["D2", ENGINEER, `${W}/issues`],
  ["D3", ENGINEER, "episode"],
  ["D5", ENGINEER, "cell"],
  ["D6", ENGINEER, `${W}/network-health`],
  ["D8", ENGINEER, `${W}/forecasts`],
  ["D9", ENGINEER, `${W}/changes`],
  ["D10", ENGINEER, "change"],
  ["D11", MANAGER, `${W}/ask`],
  ["D12", ENGINEER, `${W}/knowledge-base`],
  ["H1", MANAGER, `${W}/manager`],
  ["H2", MANAGER, `${W}/manager/workload`],
  ["H3", MANAGER, `${W}/manager/operations`],
  ["J5", ENGINEER, `/org/${ORG}/single-sign-on`],
  ["J9", ENGINEER, `${W}/settings/sites`],
  ["J15", ENGINEER, `${W}/settings/integrations`],
  ["J16", ENGINEER, `${W}/settings/devices`],
  ["J17", ENGINEER, `/org/${ORG}/deployment`],
  ["J18", ENGINEER, `/org/${ORG}/plans`],
  ["J19", ENGINEER, `/org/${ORG}/licence`],
  ["K13", ENGINEER, `${W}/field-visits`],
  ["K14", ENGINEER, "session"],
  ["G3", ENGINEER, `${W}/compliance-packs`],
];

for (const [screen, email, target] of SCREENS) {
  test(`${screen} opens on the live V1 routes without the shared error state`, async ({
    page,
  }) => {
    await signIn(page, email);
    let path = target;
    if (target === "cell") {
      const cells = await getJson<Page1>(
        page,
        `/workspaces/${NORTH}/cells?limit=1`,
      );
      path = `${W}/cells/${cells.data[0]?.id ?? 1}`;
    } else if (target === "episode") {
      const runs = await getJson<Page1>(
        page,
        `/workspaces/${NORTH}/runs?state=done&limit=8`,
      );
      let episode = "none";
      for (const run of runs.data) {
        const eps = await getJson<Page1>(
          page,
          `/workspaces/${NORTH}/episodes?run_id=${run.id}&limit=1`,
        );
        if (eps.data?.[0]) {
          episode = eps.data[0].id;
          break;
        }
      }
      path = `${W}/episodes/${episode}`;
    } else if (target === "change") {
      const list = await getJson<Page1>(
        page,
        `/workspaces/${NORTH}/changes?limit=1`,
      );
      path = `${W}/changes/${list.data?.[0]?.id ?? "none"}`;
    } else if (target === "session") {
      const list = await getJson<Page1>(
        page,
        `/workspaces/${NORTH}/field-sessions?limit=1`,
      );
      path = `${W}/field-sessions/${list.data?.[0]?.id ?? "none"}`;
    }
    test.skip(
      path.endsWith("/none"),
      "the live data holds no record for this screen",
    );
    const calls: string[] = [];
    const logs: string[] = [];
    page.on("response", (answer) => {
      const url = answer.url();
      if (answer.status() >= 400) {
        calls.push(
          `${answer.request().method()} ${url.replace(/^https?:\/\/[^/]+/, "")} ${answer.status()}`,
        );
      }
    });
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning")
        logs.push(
          `${message.text().slice(0, 200)} @ ${message.location().url}`,
        );
    });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    const alerts = (await page.getByRole("alert").allInnerTexts()).filter(
      Boolean,
    );
    const heading = await page
      .getByRole("heading", { level: 1 })
      .first()
      .innerText()
      .catch(() => "");
    mkdirSync("test-results/live", { recursive: true });
    const found = { screen, path, heading, alerts, calls, logs };
    writeFileSync(
      `test-results/live/v1-${screen}.json`,
      JSON.stringify(found, null, 2),
    );
    expect({ alerts, calls }).toEqual({ alerts: [], calls: [] });
  });
}

// Visits each V1 screen on the live stack and logs its alerts, failed API calls and console errors to a JSON file.
