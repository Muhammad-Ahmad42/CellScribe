import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "@playwright/test";

import { type Choices, heightFor, seed } from "./frame-kit";

export const SIGN_IN = "/sign-in";
export const DEMO_PASSWORD = "north-region-2026";
export const ACCOUNTS = {
  active: "muhammad.aziz@example.com",
  unverified: "sara.nasser@example.com",
  disabled: "bilal.ahmed@example.com",
  locked: "omer.farooq@example.com",
} as const;
export const REFERENCE = "4bf92f3577b34da6a3ce929d0e0e4736";
export const WRONG_BANNER =
  "That email and password don't match. Check both and try again.";
export const COMPANY = "Continue with your company account";

export interface SignInOptions {
  width?: number;
  theme?: string;
  choices?: Choices;
  path?: string;
}

export async function openSignIn(
  page: Page,
  {
    width = 1440,
    theme = "dark",
    choices = {},
    path = SIGN_IN,
  }: SignInOptions = {},
) {
  await page.setViewportSize({ width, height: heightFor(width) });
  await seed(page, { release: "v1", ...choices }, theme);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export const emailField = (page: Page) =>
  page.getByLabel("Work email", { exact: true });
export const passwordField = (page: Page) =>
  page.getByLabel("Password", { exact: true });
export const signInButton = (page: Page) =>
  page.getByRole("button", { name: "Sign in", exact: true });
export const banner = (page: Page) =>
  page
    .getByRole("region", { name: "Sign in to CellScribe" })
    .getByRole("alert");

export async function signInWith(page: Page, email: string, password: string) {
  await emailField(page).fill(email);
  await passwordField(page).fill(password);
  await signInButton(page).click();
}

type Box = [number, number, number, number];

function countInCanvas([first, second, mask]: [string, string, Box | null]) {
  const load = async (data: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    return context?.getImageData(0, 0, image.width, image.height) ?? null;
  };
  return Promise.all([load(first), load(second)]).then(([one, two]) => {
    if (!one || !two || one.width !== two.width) return 1;
    const inMask = (x: number, y: number) =>
      mask !== null &&
      x >= mask[0] &&
      x < mask[2] &&
      y >= mask[1] &&
      y < mask[3];
    let different = 0;
    for (let index = 0; index < one.data.length; index += 4) {
      const x = (index / 4) % one.width;
      if (inMask(x, Math.floor(index / 4 / one.width))) continue;
      const same = [0, 1, 2].every(
        (at) => one.data[index + at] === two.data[index + at],
      );
      if (!same) different += 1;
    }
    return different / (one.width * one.height);
  });
}

export async function shareDifferent(
  browser: Browser,
  file: string,
  capture: Buffer,
  mask: Box | null,
): Promise<number> {
  const reference = readFileSync(
    join(process.cwd(), "..", "..", "reference", "screenshots-corrected", file),
  );
  const page = await browser.newPage();
  const share = await page.evaluate(countInCanvas, [
    reference.toString("base64"),
    capture.toString("base64"),
    mask,
  ] as [string, string, Box | null]);
  await page.close();
  return share;
}

export async function badgeBox(page: Page): Promise<Box | null> {
  const box = await page.locator("[data-demo-badge]").first().boundingBox();
  if (!box) return null;
  return [
    Math.floor(box.x),
    Math.floor(box.y),
    Math.ceil(box.x + box.width),
    Math.ceil(box.y + box.height),
  ];
}
// Helpers for A1's browser tests: the fixtures' accounts and copy, opening the page, signing in, and the share of pixels off the reference.
