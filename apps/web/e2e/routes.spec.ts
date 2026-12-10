import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, type Page, test } from "@playwright/test";

import type { Release } from "@/config/flags";
import { NAV_ENTRY_LIST, type NavEntry } from "@/config/navigation";
import { accessFor, routeAccess, scopeFor } from "@/lib/navigation/access";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";

const TOOLBAR_KEY = "cellscribe-dev-toolbar";
const PARAMS: Record<string, string> = {
  issueId: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
  runId: "019a8c3a-4e65-7f76-b087-c19daebfc005",
  replyId: "019a8d21-2b3c-7d4e-8f50-6b7c8d9e0f12",
  loadId: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
  emailId: "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  reportId: "019a8c5a-1b32-7c43-8d54-9e65af7b8c90",
  episodeId: "019a8c38-3c4d-7e5f-8a60-7b8c9d0e1f03",
  cellId: "4182",
  changeId: "019a8e10-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  sessionId: "019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  proposalId: "019a8d27-8172-73a4-95b6-2b3c4d5e6f78",
  workspaceId: NORTH.id,
  organisationId: ORGANISATION.id,
};
const DENIED = "You can't open this page";
const MISSING = "Page not found";

type Tree = { [key: string]: string | Tree };
const shell = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/shell.json"), "utf8"),
) as Tree;

function titleOf(entry: NavEntry): string {
  const found = entry.title
    .split(".")
    .reduce<string | Tree | undefined>(
      (node, part) => (typeof node === "object" ? node[part] : undefined),
      shell,
    );
  return typeof found === "string" ? found : entry.title;
}

const addressOf = (entry: NavEntry) =>
  entry.path.replace(/\[([a-zA-Z]+)\]/g, (_, name: string) =>
    encodeURIComponent(PARAMS[name] ?? `${name}-1`),
  );

async function seed(page: Page, rolePreset: string, release: Release) {
  const choices = JSON.stringify({ rolePreset, release, hidden: true });
  await page.addInitScript(
    ([key, value]) => {
      if (key && value) window.sessionStorage.setItem(key, value);
    },
    [TOOLBAR_KEY, choices],
  );
}

function expected(entry: NavEntry, rolePreset: string, release: Release) {
  const me = buildMe({ preset: rolePreset, workspaceId: NORTH.id, release });
  const answer = routeAccess(entry, accessFor(me, scopeFor(entry, PARAMS)));
  if (answer === "denied") return DENIED;
  return answer === "missing" ? MISSING : titleOf(entry);
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SENT_ON = "auth.sessionExpired";

const BUILT: Record<string, RegExp> = {
  "auth.signIn": /^Sign in(?! failed)/,
  "auth.acceptInvitation": /^Accept invitation/,
  "auth.verifyEmail": /^Verify email/,
  "auth.forgotPassword": /^Forgot password/,
  "auth.resetPassword": /^Reset password/,
  "auth.signInFailed": /^Sign-in failed/,
  "onboarding.chooseWorkspace": /^Choose workspace/,
  "home.overview": /^Home/,
  "analyses.results": /^Analysis results/,
  "analyses.progress": /^Analysis progress · /,
  "analyses.dataHealth": /^Data health check · /,
  "worklist.issue": /^NR_\d+_\d+ · /,
  "worklist.episode": /^PSCell change success fell across 214 cells · Episode/,
  "network.cell": /^NR_\d+_\d+ · Cell page/,
  "changes.verification": /^X2 link repaired on ring R-12/,
  "changes.proposal": /^Sleep mode on NR_0412_2/,
  "field.session": /^Site 0233 · /,
  "approvals.queue": /^Approvals/,
  "emailAgent.reply": /^Reply to the South region analysis request/,
  "emailAgent.overview": /^Email agent/,
  "emailAgent.emailRun": /^Daily KPI report, North region/,
  "reports.preview": /^Daily KPI report · 17 Nov/,
};

async function expectAnswer(page: Page, entry: NavEntry, heading: string) {
  const first = page.getByRole("heading", { level: 1 }).first();
  await expect(first).toBeVisible();
  const own = BUILT[entry.id];
  if (heading === DENIED || heading === MISSING || !own) {
    await expect(first).toHaveText(heading);
    return;
  }
  const template = (shell.titles as Tree).document as string;
  const tail = template.split("{page}")[1] ?? "";
  await expect(page).toHaveTitle(
    new RegExp(`${own.source}.*${escaped(tail)}$`),
  );
  await expect(first).not.toHaveText(DENIED);
  await expect(first).not.toHaveText(MISSING);
}

const ROLES: readonly [string, Release][] = [
  ["manager", "v1"],
  ["care_agent", "mvp"],
];

for (const [rolePreset, release] of ROLES) {
  for (const entry of NAV_ENTRY_LIST) {
    const heading = expected(entry, rolePreset, release);
    test(`C1 every route answers: ${entry.path} as ${rolePreset} at ${release} shows "${heading}"`, async ({
      page,
    }) => {
      await seed(page, rolePreset, release);
      const address = addressOf(entry);
      const response = await page.goto(address);
      expect(response?.status()).toBe(200);
      if (entry.id === SENT_ON) {
        await expect(page).not.toHaveURL(new RegExp(`${address}$`));
        return;
      }
      await expectAnswer(page, entry, heading);
      expect(new URL(page.url()).pathname).toBe(address);
    });
  }
}

test("A9 shows for an unknown address under a workspace, in place, with a 404", async ({
  page,
}) => {
  await seed(page, "manager", "v1");
  const address = `/w/${NORTH.id}/no-such-page`;
  const response = await page.goto(address);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: MISSING })).toBeVisible();
  await expect(page.getByText(address, { exact: true })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(address);
});

test("A9 shows at the root for an address no layout claims, in the card layout", async ({
  page,
}) => {
  await seed(page, "manager", "v1");
  const response = await page.goto("/no-such-page?token=secret");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: MISSING })).toBeVisible();
  await expect(page.getByText("/no-such-page", { exact: true })).toBeVisible();
  await expect(page.getByText(/secret/)).toHaveCount(0);
});

test("C1 / opens the first workspace's start route", async ({ page }) => {
  await seed(page, "manager", "v1");
  await page.goto("/");
  await page.waitForURL(`**/w/${NORTH.id}`);
  await expect(page).toHaveTitle(/Home/);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
});

test("C1 Settings' bare address opens the first settings page allowed", async ({
  page,
}) => {
  await seed(page, "care_agent", "mvp");
  await page.goto(`/w/${NORTH.id}/settings`);
  await page.waitForURL("**/account/profile");
  await expect(
    page.getByRole("heading", { level: 1, name: "Profile" }),
  ).toBeVisible();
});
// Every 06b route answers 200 with its own title, its stub's heading, A8 or A9 as access says, for two roles; then / and addresses.
