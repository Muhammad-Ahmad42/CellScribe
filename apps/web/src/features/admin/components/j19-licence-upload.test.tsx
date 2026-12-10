import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  licenceFile,
  renderLicence,
  resetLicence,
  testLicenceWords,
  withLicenceVariant,
} from "../mocks/licence-test-kit";
import { licenceService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/north/licence",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testLicenceWords;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetLicence();
});

const row = (name: string) =>
  screen.getByText(name, { selector: "dt" }).closest("div") as HTMLElement;
const input = () => screen.findByLabelText(words.upload.input);
const install = () => screen.getByRole("button", { name: "Install licence" });

async function choose(file: File) {
  const user = userEvent.setup({ applyAccept: false });
  await user.upload(await input(), file);
  return user;
}

describe("J19 Licence upload", () => {
  it("J19 validates the chosen file", async () => {
    withLicenceVariant("licenceExpiring");
    renderLicence();
    await screen.findByText("Licence in force");
    expect(install()).toHaveAttribute("aria-disabled", "true");
    await choose(licenceFile("big.json", 2 * 1024 * 1024));
    expect(await screen.findByText("This file is too large.")).toBeVisible();
    expect(screen.getByText("big.json")).toBeVisible();
    expect(install()).toHaveAttribute("aria-disabled", "true");
    await choose(licenceFile("notes.txt"));
    expect(
      (await screen.findAllByText("Choose a licence file."))[0],
    ).toBeVisible();
    await choose(licenceFile("licence.json"));
    expect(await screen.findByText("licence.json")).toBeVisible();
    expect(screen.queryByText("Choose a licence file.")).toBeNull();
    expect(install()).not.toHaveAttribute("aria-disabled");
  });

  it("J19 installs a licence and shows rejections", async () => {
    const send = vi.spyOn(licenceService, "install");
    renderLicence();
    const user = await choose(licenceFile("renewed.json"));
    await user.click(install());
    expect(
      await screen.findByText("Licence installed · expires 30 Jun 2028"),
    ).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
    const [, sent, options] = send.mock.calls[0] ?? [];
    expect(sent?.name).toBe("renewed.json");
    expect(options?.idempotencyKey).toEqual(expect.any(String));
    expect(screen.queryByText("renewed.json")).toBeNull();
    expect(row("Expires")).toHaveTextContent("30 Jun 2028");
    for (const [name, line] of [
      ["malformed.json", words.refusals.malformed],
      ["bad-signature.json", words.refusals.signatureInvalid],
      ["other-organisation.json", words.refusals.wrongOrganisation],
    ] as const) {
      const again = await choose(licenceFile(name));
      await again.click(install());
      expect(await screen.findByRole("alert")).toHaveTextContent(line);
      expect(screen.getByText(name)).toBeVisible();
    }
  });

  it("J19 keeps the file when the install fails", async () => {
    withLicenceVariant("licenceInstallFails");
    renderLicence();
    const user = await choose(licenceFile("renewed.json"));
    await user.click(install());
    expect(
      await screen.findByText("Couldn't install the licence"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getByText("renewed.json")).toBeVisible();
    cleanup();
    resetLicence();
    withLicenceVariant("licenceRateLimited");
    renderLicence();
    const limited = await choose(licenceFile("renewed.json"));
    await limited.click(install());
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeInTheDocument();
  });

  it("J19 explains the disabled upload", async () => {
    withLicenceVariant("licenceNoManage");
    renderLicence();
    await screen.findByText("Licence in force");
    const choice = screen.getAllByRole("button", { name: "Choose file" })[0];
    expect(choice).toHaveAttribute("aria-disabled", "true");
    expect(install()).toHaveAttribute("aria-disabled", "true");
    choice?.focus();
    expect(choice).toHaveFocus();
    expect(choice).toHaveAccessibleDescription("Ask an organisation admin.");
    expect(install()).toHaveAccessibleDescription("Ask an organisation admin.");
  });

  it("J19 accepts an upload when read-only", async () => {
    withLicenceVariant("licenceReadOnly");
    renderLicence();
    const user = await choose(licenceFile("renewed.json"));
    await user.click(install());
    expect(
      await screen.findByText("Licence installed · expires 30 Jun 2028"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/CellScribe is read-only/)).toBeNull();
    expect(row("Status")).toHaveTextContent("Valid");
  });
});
// Unit tests of J19's upload (J19 §13, AC 6 to 9): the file checks, an install and each refusal, a failed install, and no right to upload.
