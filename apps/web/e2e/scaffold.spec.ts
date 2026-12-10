import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.defineProperty(window, "policyViolations", { value: seen });
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
});

test("2.1 scaffold: the home route answers with its security headers", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  const headers = response?.headers() ?? {};
  const policy = headers["content-security-policy"] ?? "";
  expect(policy).toContain("'strict-dynamic'");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).not.toContain("unsafe-eval");
  expect(policy).toContain("style-src-attr 'unsafe-inline'");
  expect(policy.replace("style-src-attr 'unsafe-inline'", "")).not.toContain(
    "unsafe-inline",
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["x-powered-by"]).toBeUndefined();

  await expect(page.locator("main#main")).toBeAttached();
});

for (const path of [
  "/invitations/inv-new",
  "/verify-email?token=verify-valid",
  "/reset-password/reset-valid",
  "/sign-in?returnTo=%2Finvitations%2Finv-new",
  "/session-expired",
]) {
  test(`A page opened by a link sends no referrer: ${path}`, async ({
    request,
  }) => {
    const { [`referrer-policy`]: policy } = (await request.get(path)).headers();
    expect(policy).toBe("no-referrer");
  });
}

test("2.1 scaffold: every server-rendered script carries the request's nonce", async ({
  page,
}) => {
  const response = await page.goto("/");
  const policy = response?.headers()["content-security-policy"] ?? "";
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  expect(nonce).toBeTruthy();

  const html = (await response?.text()) ?? "";
  const scripts = html.match(/<script\b[^>]*>/g) ?? [];
  expect(scripts.length).toBeGreaterThan(0);
  for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`);
});

test("2.3 security: a prefetch request with a forged nonce still gets the proxy's nonce and policy", async ({
  request,
}) => {
  const response = await request.get("/", {
    headers: {
      "next-router-prefetch": "1",
      "x-nonce": "forged",
      "x-cellscribe-ground": "none",
    },
  });
  const policy = response.headers()["content-security-policy"] ?? "";
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  expect(nonce).toBeTruthy();
  expect(nonce).not.toBe("forged");
  const html = await response.text();
  expect(html).not.toContain('nonce="forged"');
  expect(html).toContain('data-ground="image"');
});

test("2.1 scaffold: the page loads with no content security policy violation", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const violations = await page.evaluate(() =>
    Reflect.get(window, "policyViolations"),
  );
  expect(violations).toEqual([]);
});

test("2.1 scaffold: the violation listener catches a script without the nonce", async ({
  page,
}) => {
  await page.route("**/probe", (route) =>
    route.fulfill({
      contentType: "text/html",
      headers: { "content-security-policy": "script-src 'nonce-probe'" },
      body: "<!doctype html><script>document.title = 'ran';</script>",
    }),
  );
  await page.goto("/probe");
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "policyViolations")))
    .toHaveLength(1);
  expect(await page.title()).not.toBe("ran");
});
// Browser tests of the scaffold's production build: the 06 §16 headers, nonced scripts even on a forged prefetch, no policy violations.
