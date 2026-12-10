import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type * as LogoChecks from "../lib/logo-checks";
import {
  logoFile,
  renderBranding,
  resetBranding,
  stubObjectUrls,
  testBrandingWords,
  withBranding,
} from "../mocks/branding-test-kit";
import { brandingService } from "../services";

vi.mock("../lib/logo-checks", async (importOriginal) => {
  const actual = await importOriginal<typeof LogoChecks>();
  const sizes: Record<string, { width: number; height: number }> = {
    "logo-wide.png": { width: 400, height: 80 },
    "logo-small.png": { width: 60, height: 30 },
  };
  return {
    ...actual,
    readImageSize: async (url: string) =>
      sizes[url.split("-").slice(1).join("-")] ?? null,
  };
});

const words = testBrandingWords();

beforeEach(() => {
  stubObjectUrls();
  withBranding();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetBranding();
});

const nameField = () =>
  screen.findByRole("textbox", { name: "Name on reports" });
const preview = () => screen.getByRole("region", { name: "Report preview" });
const fileInput = () =>
  screen.getByLabelText<HTMLInputElement>("Choose a PNG or JPEG logo");

async function choose(file: File) {
  const user = userEvent.setup({ applyAccept: false });
  await user.upload(fileInput(), file);
  return user;
}

describe("J20 Branding", () => {
  it("J20 shows the branding and its preview", async () => {
    renderBranding();
    expect(await nameField()).toHaveValue("Sample Telecom");
    const card = screen.getByRole("region", { name: "On reports" });
    for (const text of [
      "sample-telecom.png",
      "0.1 MB · 320 × 80 px",
      "18 Nov 2026 · 07:30 by Muhammad Aziz",
      words.card.savedLine,
    ]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
    expect(within(preview()).getByText("Sample Telecom")).toBeInTheDocument();
    expect(within(preview()).getByText(words.preview.hint)).toBeInTheDocument();
    expect(
      within(preview()).getByText("Times in Asia/Riyadh · UTC+03:00"),
    ).toBeInTheDocument();
    expect(preview().querySelector("img")).not.toBeNull();
  });

  it("J20 shows the name alone with no logo", async () => {
    withBranding({ scenario: "empty" });
    renderBranding();
    expect(await screen.findByText(words.drop.prompt)).toBeInTheDocument();
    expect(screen.getByText(words.drop.note)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose a file" })).toBeVisible();
    expect(within(preview()).getByText("Sample Telecom")).toBeInTheDocument();
    expect(preview().querySelector("img")).toBeNull();
  });

  it("J20 previews changes before saving", async () => {
    withBranding({ scenario: "empty" });
    renderBranding();
    const field = await nameField();
    const user = await choose(logoFile("logo-wide.png", "image/png"));
    expect(await screen.findByText(words.chosen.ready)).toBeInTheDocument();
    const status = screen.getByText(
      "logo-wide.png ready to save. The preview shows it.",
    );
    expect(status).toHaveAttribute("role", "status");
    expect(preview().querySelector("img")?.getAttribute("src")).toMatch(
      /^blob:/,
    );
    await user.clear(field);
    await user.type(field, "North Mobile");
    expect(within(preview()).getByText("North Mobile")).toBeInTheDocument();
    expect(within(preview()).getByText(words.preview.unsaved)).toBeVisible();
  });

  it("J20 refuses a logo that breaks the rules", async () => {
    const upload = vi.spyOn(brandingService, "uploadLogo");
    withBranding({ scenario: "empty" });
    renderBranding();
    await nameField();
    const cases = [
      [
        logoFile("logo.svg", "image/svg+xml"),
        "Wrong type",
        words.rules.wrongType,
      ],
      [
        logoFile("logo-large.png", "image/png", 3 * 1024 * 1024),
        "Too large",
        words.rules.tooLarge,
      ],
      [
        logoFile("logo-small.png", "image/png"),
        "Too small",
        words.rules.tooShort,
      ],
    ] as const;
    for (const [file, pill, line] of cases) {
      await choose(file);
      expect(await screen.findByText(pill)).toBeInTheDocument();
      expect(screen.getAllByText(line).length).toBeGreaterThan(0);
      expect(preview().querySelector("img")).toBeNull();
    }
    const save = screen.getByRole("button", { name: "Save branding" });
    expect(save).toHaveAttribute("aria-disabled", "true");
    await userEvent.setup().click(save);
    expect(upload).not.toHaveBeenCalled();
  });
});
// Unit tests of J20 (J20 §13, AC 1 to 4): the branding and its preview, the name alone, changes previewed, and refused logos.
