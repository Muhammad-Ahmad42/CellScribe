import { expect, type Page, test } from "@playwright/test";

import { REPLY, replyVariant } from "./approvals-kit";
import { openFrame, recordViolations, violations } from "./frame-kit";

const INERT_PARSE = [
  {
    because: "DOMPurify's DOMParser document refuses the email's handlers",
    event: "script-src-attr inline",
    console: "Executing inline event handler violates",
  },
  {
    because: "DOMPurify's DOMParser document refuses the email's style element",
    event: "style-src-elem inline",
    console: "Applying inline style violates",
  },
  {
    because: "DOMPurify's DOMParser document refuses the email's base",
    event: "base-uri https://phish.example/",
    console: "Setting the document's base URI",
  },
];

const expected = (text: string, by: "event" | "console") =>
  INERT_PARSE.some((cause) => text.startsWith(cause[by]));

function watch(page: Page, origin: string) {
  const seen = { outside: [] as string[], dialogs: [] as string[] };
  const reported: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const web = url.protocol.startsWith("http");
    if (web && url.origin !== origin) seen.outside.push(request.url());
  });
  page.on("console", (message) => {
    const text = message.text();
    if (/content security policy|refused to/i.test(text)) reported.push(text);
  });
  page.on("dialog", (dialog) => {
    seen.dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  return { seen, reported };
}

test.describe("F5 · a hostile HTML email", () => {
  test("F5 loads, runs and opens nothing from it, and keeps none of its active parts", async ({
    page,
    baseURL,
  }) => {
    const { seen } = watch(page, new URL(baseURL ?? "").origin);
    await openFrame(page, REPLY, { choices: replyVariant("replyUnsafeHtml") });
    const frame = page.frameLocator("main article iframe");
    await expect(frame.getByText("Week 46 is due today.")).toBeVisible();
    await expect(frame.getByText("Sign in here")).toBeVisible();
    await expect(
      frame.locator("a, img, form, input, iframe, svg, style, link, script"),
    ).toHaveCount(0);
    await frame.getByText("Sign in here").click();
    await expect(page).toHaveURL(REPLY);
    expect(page.frames()).toHaveLength(2);
    expect(seen).toEqual({ outside: [], dialogs: [] });
    const source = await page
      .locator("main article iframe")
      .getAttribute("srcdoc");
    expect(source).not.toContain("nonce");
  });

  test("F5's only policy reports are of what the sanitiser's inert parse refuses", async ({
    page,
    baseURL,
  }) => {
    const { reported } = watch(page, new URL(baseURL ?? "").origin);
    await recordViolations(page);
    await openFrame(page, REPLY, { choices: replyVariant("replyUnsafeHtml") });
    const frame = page.frameLocator("main article iframe");
    await expect(frame.getByText("Week 46 is due today.")).toBeVisible();
    const events = await violations(page);
    expect(events.filter((each) => !expected(each, "event"))).toEqual([]);
    expect(reported.filter((each) => !expected(each, "console"))).toEqual([]);
  });

  test("F5's plain email raises no policy report at all", async ({
    page,
    baseURL,
  }) => {
    const { seen, reported } = watch(page, new URL(baseURL ?? "").origin);
    await recordViolations(page);
    await openFrame(page, REPLY, { choices: replyVariant("") });
    await expect(
      page.getByText("List any cell below the 99.0% availability target"),
    ).toBeVisible();
    expect(await violations(page)).toEqual([]);
    expect(reported).toEqual([]);
    expect(seen).toEqual({ outside: [], dialogs: [] });
  });
});
// F5 over an email that tries to load, run, submit, frame and redirect: nothing does, and the reports are the inert parse's own.
