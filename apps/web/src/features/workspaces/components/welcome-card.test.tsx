import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";

import {
  adminNoMembership,
  memberOnly,
  ORGANISATION_ID,
  renderSetup,
  setSetupControls,
  setupWords as words,
  withVariant,
} from "../mocks/setup-test-kit";
import { WelcomeCard } from "./welcome-card";

const route = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92" }),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

const card = (
  <WelcomeCard
    organisationId={ORGANISATION_ID}
    page="Welcome"
    words={words.welcome}
    common={words.common}
    access={words.access}
  />
);

beforeEach(() => setSetupControls());
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("B1 welcome card (B1 §8)", () => {
  it("B1 greets the admin and names the organisation", async () => {
    renderSetup(card);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Welcome, Layla Haddad",
      }),
    ).toBeVisible();
    expect(
      screen.getByText("Set up CellScribe for Sample Telecom."),
    ).toBeVisible();
  });

  it("B1 lists the three setup steps with the first current", async () => {
    renderSetup(card);
    const steps = await screen.findByRole("list", { name: "Setup steps" });
    const items = within(steps).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute("aria-current", "step");
    expect(items[1]).not.toHaveAttribute("aria-current");
    expect(items[2]).toHaveTextContent("Setup checklist");
    expect(items[2]).toHaveTextContent("Connect data, upload a first file");
  });

  it("B1 links Start setup to Organisation details", async () => {
    renderSetup(card);
    const start = await screen.findByRole("link", { name: "Start setup" });
    expect(start).toHaveAttribute(
      "href",
      `/org/${ORGANISATION_ID}/setup/organisation`,
    );
  });

  it("B1 shows the error state and retries", async () => {
    const { user } = renderSetup(card, adminNoMembership, (fake) => {
      fake.service.getMe.mockRejectedValueOnce(problemFixtures.timeout);
    });
    expect(await screen.findByText("Couldn't load your account")).toBeVisible();
    expect(
      screen.getByText("The request timed out. Nothing was lost."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /Welcome/ }),
    ).toBeVisible();
  });

  it("B1 shows Access denied without organisations.manage", async () => {
    renderSetup(card, memberOnly);
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });

  it("B1 shows the loading card with no copy", () => {
    renderSetup(card);
    expect(screen.getByRole("status", { busy: true })).toBeInTheDocument();
  });

  it("B1 offers Manage workspaces when the organisation has workspaces", async () => {
    setSetupControls(withVariant("organisationWithWorkspaces"));
    renderSetup(card, adminNoMembership);
    expect(
      await screen.findByText(
        "Sample Telecom already has 2 workspaces. You can see them and add yourself to one.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Manage workspaces" }),
    ).toHaveAttribute("href", `/org/${ORGANISATION_ID}/workspaces`);
  });

  it("B1 shows the sign-out failure", async () => {
    const { fake, user } = renderSetup(card);
    fake.service.signOut.mockRejectedValueOnce(new Error("down"));
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't sign you out. Try again.",
    );
  });
});
// B1's acceptance criteria 1, 2, 5 and 7 (B1 §13), its loading card, the Q1 line and the sign-out failure.
