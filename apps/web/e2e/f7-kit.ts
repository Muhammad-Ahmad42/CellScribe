import type { Page } from "@playwright/test";

import { type Choices, NORTH } from "./frame-kit";

export const QUARANTINE = `/w/${NORTH}/email-agent/quarantine`;
export const STATEMENT = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";
export const PAYMENT = "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a03";
export const INFECTED = "019a8d2d-4b5c-7d6e-8f7a-8b9c0d1e2f01";

export const F7_CHOICES: Choices = {
  release: "mvp",
  clock: "referenceMorning",
  rolePreset: "workspace_admin",
  variants: { session: "designedShell" },
};

export const f7With = (more: Choices): Choices => ({ ...F7_CHOICES, ...more });

export const quarantineTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Quarantine" });

export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

export const subjectLink = (page: Page, name: string) =>
  page.getByRole("link", { name }).filter({ visible: true }).first();
// What F7's browser tests share: its address, three held emails, the choices as a workspace admin, and a few measures.
