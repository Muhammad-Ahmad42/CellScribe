import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import {
  renderLicence,
  resetLicence,
  setLicenceControls,
  testLicenceWords,
  withLicenceVariant,
} from "../mocks/licence-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/north/licence",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testLicenceWords;

afterEach(() => {
  cleanup();
  resetLicence();
});

const row = (name: string) =>
  screen.getByText(name, { selector: "dt" }).closest("div") as HTMLElement;

describe("J19 Licence", () => {
  it("J19 shows the licence", async () => {
    setLicenceControls();
    renderLicence();
    expect(
      await screen.findByRole("heading", { name: "Licence in force" }),
    ).toBeVisible();
    expect(row("Licensed to")).toHaveTextContent("Sample Telecom");
    expect(row("Status")).toHaveTextContent("Valid");
    expect(row("Expires")).toHaveTextContent("30 Jun 2027");
    expect(row("Cell limit")).toHaveTextContent("5,000 cells");
    expect(row("Workspace limit")).toHaveTextContent("10 workspaces");
    expect(row("Grace period")).toHaveTextContent("30 days");
    expect(row("Key ID")).toHaveTextContent("key-2026-01");
    const features = screen.getByRole("region", { name: "Features" });
    expect(within(features).getByText("Ask CellScribe")).toBeVisible();
    expect(within(features).getAllByText("Included")).toHaveLength(4);
    expect(screen.getByRole("link", { name: words.side.usage })).toBeVisible();
  });

  it("J19 warns before and after expiry", async () => {
    withLicenceVariant("licenceExpiring");
    renderLicence();
    expect(await screen.findByText("Expires soon")).toBeVisible();
    expect(
      screen.getByText("Your licence expires on 10 Dec 2026."),
    ).toBeVisible();
    cleanup();
    resetLicence();
    withLicenceVariant("licenceGrace");
    renderLicence();
    await screen.findByText("Your licence expired on 5 Nov 2026.");
    expect(row("Status")).toHaveTextContent("Grace period");
    expect(
      screen.getByText("Your licence expired on 5 Nov 2026."),
    ).toBeVisible();
    expect(screen.getByText(/becomes read-only on 5 Dec 2026/)).toBeVisible();
    expect(screen.getByText("Read-only from 5 Dec 2026")).toBeVisible();
    cleanup();
    resetLicence();
    withLicenceVariant("licenceReadOnly");
    renderLicence();
    expect(
      await screen.findByText(
        "Your licence has expired and CellScribe is read-only.",
      ),
    ).toBeVisible();
    expect(row("Status")).toHaveTextContent("Read-only");
  });

  it("J19 tells a missing limit from zero", async () => {
    withLicenceVariant("licenceNoLimits");
    renderLicence();
    await screen.findByText("Cell limit");
    const cells = row("Cell limit");
    expect(cells).toHaveTextContent(words.card.noLimit);
    expect(cells).not.toHaveTextContent(/0 cells/);
    expect(row("Workspace limit")).toHaveTextContent(words.card.noLimit);
  });

  it("J19 shows its states", async () => {
    setLicenceControls({ scenario: "empty" });
    renderLicence();
    expect(await screen.findByText("No licence file")).toBeVisible();
    expect(screen.getByText(words.empty.line)).toBeVisible();
    expect(screen.queryByRole("region", { name: "Features" })).toBeNull();
    cleanup();
    resetLicence();
    setLicenceControls({ scenario: "error" });
    renderLicence();
    expect(await screen.findByText("Couldn't load the licence")).toBeVisible();
    expect(screen.getByRole("button", { name: /Retry/ })).toBeVisible();
    cleanup();
    resetLicence();
    setLicenceControls({ scenario: "no_permission" });
    renderLicence();
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  it("J19 shows the loading state in its own layout", () => {
    setLicenceControls({ scenario: "slow" });
    const view = renderLicence(meFixtures.orgAdmin);
    expect(view.container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Licence" })).toBeVisible();
  });
});
// Unit tests of J19's read (J19 §13, AC 3 to 5, 10): the licence, its warnings, a missing limit, and the empty, error and 403 states.
