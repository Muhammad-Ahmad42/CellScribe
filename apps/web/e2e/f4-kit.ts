import type { Page } from "@playwright/test";

import { NORTH } from "./frame-kit";

export const JOBS = `/w/${NORTH}/email-agent/jobs`;

export const F4_CHOICES = {
  release: "v1",
  clock: "referenceMorning",
  rolePreset: "engineer",
};

export const f4With = (more: Record<string, unknown>) => ({
  ...F4_CHOICES,
  ...more,
});

export const queueTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Processing queue" });

export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

export async function rounded(page: Page, selector: string) {
  const found = await page.locator(selector).first().boundingBox();
  if (!found) return null;
  const { x, y, width, height } = found;
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}
// What F4's browser tests share: its address, the engineer's choices at the reference morning, and a few measures.
