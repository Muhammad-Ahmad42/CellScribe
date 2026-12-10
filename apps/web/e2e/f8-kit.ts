import type { Page } from "@playwright/test";

import { NORTH } from "./frame-kit";

export const COMPLAINTS = `/w/${NORTH}/email-agent/complaints`;
export const HARBOUR = "019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01";
export const complaintPath = (id: string) => `${COMPLAINTS}?complaint=${id}`;

export const F8_CHOICES = {
  release: "mvp",
  clock: "referenceMorning",
  rolePreset: "care_agent",
  variants: { session: "designedShell" },
};

export const f8With = (more: Record<string, unknown>) => ({
  ...F8_CHOICES,
  ...more,
});

export const listTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Complaints" });

export const placeTitle = (page: Page, place: string) =>
  page.getByRole("heading", { level: 1, name: place });

export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
// What F8's browser tests share: its addresses, the choices at the reference morning for a care agent and a few measures.
