import type { Page } from "@playwright/test";

import { type Choices, NORTH } from "./frame-kit";

export const REPLIES = `/w/${NORTH}/email-agent/replies`;
export const SOUTH_REPLY = "019a8d00-0000-7000-8000-000000000002";
export const SOUTH_EMAIL = "019a8d00-0000-7000-8000-000000001002";

export const F6_CHOICES: Choices = {
  release: "mvp",
  clock: "referenceMorning",
  variants: { session: "designedShell" },
};

export const f6With = (more: Choices): Choices => ({ ...F6_CHOICES, ...more });

export const repliesTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Sent replies" });

export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

export const subjectLink = (page: Page, name: string) =>
  page.getByRole("link", { name }).filter({ visible: true }).first();
// What F6's browser tests share: its address, the choices at the reference morning and a few measures.
