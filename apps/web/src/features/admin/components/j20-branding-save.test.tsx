import { cleanup, screen } from "@testing-library/react";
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
  withBrandingVariant,
} from "../mocks/branding-test-kit";
import { brandingService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/branding",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("../lib/logo-checks", async (importOriginal) => {
  const actual = await importOriginal<typeof LogoChecks>();
  return {
    ...actual,
    readImageSize: async () => ({ width: 400, height: 80 }),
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

async function change(withFile: boolean) {
  const user = userEvent.setup({ applyAccept: false });
  const field = await nameField();
  await user.clear(field);
  await user.type(field, "North Mobile");
  if (withFile) {
    const input = screen.getByLabelText("Choose a PNG or JPEG logo");
    await user.upload(input, logoFile("logo-wide.png", "image/png"));
    await screen.findByText(words.chosen.ready);
  }
  await user.click(screen.getByRole("button", { name: "Save branding" }));
  return field;
}

describe("J20 Branding saves", () => {
  it("J20 saves the logo and the name", async () => {
    const upload = vi.spyOn(brandingService, "uploadLogo");
    const name = vi.spyOn(brandingService, "saveName");
    renderBranding();
    await change(true);
    expect(await screen.findByText(words.toasts.saved)).toBeInTheDocument();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(name).toHaveBeenCalledTimes(1);
    const [, logo, logoOptions] = upload.mock.calls[0] ?? [];
    const [, body, nameOptions] = name.mock.calls[0] ?? [];
    expect(logo?.file.name).toBe("logo-wide.png");
    expect(logoOptions?.ifMatch).toBe('"4"');
    expect(logoOptions?.idempotencyKey).toEqual(expect.any(String));
    expect(body).toEqual({ display_name: "North Mobile" });
    expect(nameOptions?.ifMatch).toBe('"5"');
    expect(nameOptions?.idempotencyKey).not.toBe(logoOptions?.idempotencyKey);
    expect(upload.mock.invocationCallOrder[0]).toBeLessThan(
      name.mock.invocationCallOrder[0] ?? 0,
    );
    expect(screen.queryByText(words.preview.unsaved)).toBeNull();
  });

  it("J20 keeps changes when a save fails", async () => {
    withBrandingVariant("brandingPartialSave");
    renderBranding();
    const field = await change(true);
    expect(await screen.findByText(words.banners.partialLead)).toBeVisible();
    expect(field).toHaveValue("North Mobile");
    cleanup();
    resetBranding();
    withBrandingVariant("brandingConflict");
    renderBranding();
    const conflicted = await change(false);
    expect(await screen.findByText(words.banners.conflictLead)).toBeVisible();
    expect(conflicted).toHaveValue("North Mobile");
    cleanup();
    resetBranding();
    withBrandingVariant("brandingSaveError");
    renderBranding();
    const failed = await change(false);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.banners.saveFailed,
    );
    expect(failed).toHaveValue("North Mobile");
  });

  it("J20 is view only without branding.manage", async () => {
    withBranding({ rolePreset: "engineer" });
    renderBranding();
    const field = await nameField();
    expect(field).toHaveAttribute("readonly");
    expect(
      screen.getByText("Workspace admins can change the branding."),
    ).toBeInTheDocument();
    expect(screen.getByText(words.viewOnly.lead)).toBeInTheDocument();
    for (const name of [
      "Save branding",
      "Replace the logo",
      "Remove the logo",
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    cleanup();
    withBranding({ scenario: "no_permission" });
    renderBranding();
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeInTheDocument();
  });

  it("J20 shows only the MVP branding", async () => {
    withBranding({ release: "mvp" });
    renderBranding();
    await nameField();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.queryByText(/colour|domain|sender|footer|cover/i)).toBeNull();
  });
});
// Unit tests of J20 (J20 §13, AC 5, 8 to 10): logo then name with If-Match and keys, kept input on failure, view only, MVP only.
