import type { Page } from "@playwright/test";

import { NORTH } from "./frame-kit";

export const OVERVIEW = `/w/${NORTH}/email-agent`;

export const F1_CHOICES = {
  release: "mvp",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

export const f1With = (more: Record<string, unknown>) => ({
  ...F1_CHOICES,
  ...more,
});

export const overviewTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Email agent" });

export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

export const outcomeCards = (page: Page) => page.getByRole("article");
// What F1's browser tests share: its address, the choices at the reference morning and a few measures.
