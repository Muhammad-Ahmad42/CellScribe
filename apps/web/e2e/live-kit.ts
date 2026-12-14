import { expect, type Page } from "@playwright/test";

export const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const ORG = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
export const ENGINEER = "layla.haddad@example.com";
export const MANAGER = "bilal.ahmed@example.com";
export const HOOK_API = "http://127.0.0.1:8010";
export const MAILPIT = "http://127.0.0.1:8025";

const HEADERS = [
  "Date",
  "Cell Name",
  "PSCell Change Success Rate (%)",
  "PSCell Change Successes",
  "PSCell Change Attempts",
  "SgNB Addition Success Rate (%)",
  "SgNB Addition Successes",
  "SgNB Addition Attempts",
  "RRC Setup Success Rate (%)",
  "RRC Setup Successes",
  "RRC Setup Attempts",
  "DL User Throughput (Mbps)",
  "Cell Availability (%)",
  "Call Drop Rate (%)",
  "Call Drops",
  "Call Attempts",
];

export async function signIn(page: Page, email: string) {
  const hint = encodeURIComponent(email);
  await page.goto(`/auth/sign-in?returnTo=%2F&hint=${hint}`);
  await page.locator("#username").fill(email);
  await page
    .locator("#password")
    .fill(process.env.CELLSCRIBE_DEV_USER_PASSWORD ?? "");
  await page.locator("#kc-login").click();
  await page.waitForURL((url) => url.origin === "http://localhost:8088");
  const me = await page.request.get("/api/v1/me", { headers: apiHeaders() });
  expect(me.status()).toBe(200);
}

export const apiHeaders = (extra: Record<string, string> = {}) => ({
  "X-CellScribe-Request": "1",
  Accept: "application/json",
  ...extra,
});

export async function getJson<T>(page: Page, path: string): Promise<T> {
  const answer = await page.request.get(`/api/v1${path}`, {
    headers: apiHeaders(),
  });
  return (await answer.json()) as T;
}

function ratio(good: number, attempts: number) {
  const successes = Math.round((attempts * good) / 100);
  return [
    ((100 * successes) / attempts).toFixed(2),
    String(successes),
    String(attempts),
  ];
}

export function dayText(daysBack: number) {
  const day = new Date(Date.now() - daysBack * 86400000);
  return day.toISOString().slice(0, 10);
}

export function kpiCsv(prefix: string, days = 30, cells = 6) {
  const rows = [HEADERS.join(",")];
  for (let back = days; back >= 1; back -= 1) {
    for (let cell = 1; cell <= cells; cell += 1) {
      const bad = back === 1 && cell === cells;
      const wobble = ((cell * 7 + back) % 5) / 10;
      const rrc = bad ? 82 : 99.2 + wobble;
      const dropRate = bad ? 4.5 : 0.4 + wobble / 3;
      const calls = 8000 + back * 13 + cell;
      const drops = Math.round((calls * dropRate) / 100);
      rows.push(
        [
          dayText(back),
          `${prefix}_${String(cell).padStart(2, "0")}`,
          ...ratio(97.5 + wobble, 2000 + cell),
          ...ratio(96.5 + wobble, 3000 + cell),
          ...ratio(rrc, 9000 + back),
          (140 + wobble * 10).toFixed(1),
          (99.7 + wobble / 5).toFixed(2),
          ((100 * drops) / calls).toFixed(2),
          String(drops),
          String(calls),
        ].join(","),
      );
    }
  }
  return `${rows.join("\n")}\n`;
}

export async function upload(page: Page, name: string, csv: string) {
  return page.request.post(`/api/v1/workspaces/${NORTH}/files`, {
    headers: apiHeaders({ "Idempotency-Key": crypto.randomUUID() }),
    multipart: {
      file: { name, mimeType: "text/csv", buffer: Buffer.from(csv) },
    },
  });
}

export async function visit(page: Page, path: string) {
  const failed: string[] = [];
  page.on("response", (answer) => {
    if (answer.url().includes("/api/v1/") && answer.status() >= 400) {
      failed.push(
        `${answer.request().method()} ${answer.url()} ${answer.status()}`,
      );
    }
  });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return failed;
}

// Helpers for the live smoke flows: sign-in through Keycloak, API setup calls, a KPI file builder and a visit log.
