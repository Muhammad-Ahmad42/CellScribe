import { act, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  checklistPage,
  renderSetupPage,
  setSetupPage,
  stepCard,
  withSetup,
} from "../mocks/setup-checklist-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const W = `/w/${NORTH.id}`;
const LOAD = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const MVP = [
  ["Connect data", "Required", "Done18 Nov 2026 · 09:05"],
  ["Upload a first file", "Required", "Done18 Nov 2026 · 09:40"],
  ["Check data health", "Required", "To do"],
  ["Set the schedule", "Required", "To do"],
  [
    "Review the action library",
    "Optional",
    "SkippedSkipped by Layla Haddad on 18 Nov 2026",
  ],
  ["Invite the team", "Optional", "To do"],
] as const;

const button = (name: string) => screen.findByRole("button", { name });

describe("B5 Setup checklist", () => {
  beforeEach(() => setSetupPage());

  it("B5 lists the six setup steps in order with their state", async () => {
    renderSetupPage(checklistPage);
    const list = await screen.findByRole("list", { name: "Setup steps" });
    const cards = within(list).getAllByRole("article");
    expect(cards).toHaveLength(MVP.length);
    MVP.forEach(([title, label, state], index) => {
      const card = cards[index];
      if (!card) throw new Error(`No card ${index + 1}`);
      const heading = within(card).getByRole("heading", { level: 2 });
      expect(heading).toHaveTextContent(title);
      expect(card).toHaveAccessibleName(title);
      expect(card).toHaveTextContent(`Step ${index + 1} · ${label}`);
      expect(card).toHaveTextContent(`State${state}`);
      expect(heading.nextElementSibling?.textContent).toMatch(/\.$/);
    });
    expect(
      screen.getByText("North region · 2 of 6 steps done"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Setup checklist" }),
    ).toBeInTheDocument();
  });

  it("B5 shows Import sites and cells only with the V1 flag", async () => {
    const { unmount } = renderSetupPage(checklistPage);
    await stepCard("Connect data");
    expect(screen.queryByText("Import sites and cells")).toBeNull();
    unmount();
    setSetupPage({ release: "v1" });
    renderSetupPage(checklistPage);
    const card = await stepCard("Import sites and cells");
    expect(card.getByText("Step 7 · Optional")).toBeInTheDocument();
    expect(
      screen.getByText("North region · 2 of 7 steps done"),
    ).toBeInTheDocument();
  });

  it("B5 links each step's button to its page with ?from=setup", async () => {
    renderSetupPage(checklistPage);
    await stepCard("Connect data");
    const links = [
      ["Open Connect data", `${W}/settings/data-sources`],
      ["Open Upload a first file", `${W}/analyses/uploads`],
      ["Start Check data health", `${W}/analyses/loads/${LOAD}`],
      ["Start Set the schedule", `${W}/settings/schedules`],
      ["Resume Review the action library", `${W}/settings/action-library`],
      ["Start Invite the team", `${W}/setup/invitations`],
    ] as const;
    for (const [name, href] of links) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        `${href}?from=setup`,
      );
    }
  });

  it("B5 opens File formats and mapping while the columns do not map", async () => {
    withSetup("setupMappingNeeded");
    renderSetupPage(checklistPage);
    const card = await stepCard("Upload a first file");
    expect(card.getByRole("link")).toHaveAttribute(
      "href",
      `${W}/settings/file-formats?from=setup`,
    );
  });

  it("B5 holds Check data health until a first file is there", async () => {
    withSetup("setupNew");
    renderSetupPage(checklistPage);
    const card = await stepCard("Check data health");
    expect(card.getByText("Waiting")).toBeInTheDocument();
    expect(card.getByText("Needs a first file")).toBeInTheDocument();
    const start = card.getByRole("button", { name: "Start Check data health" });
    expect(start).toHaveAttribute("aria-disabled", "true");
    expect(start).toHaveAccessibleDescription("Upload a first file first");
    expect(card.queryByRole("link")).toBeNull();
  });

  it("B5 disables Finish setup until the required steps are done", async () => {
    const { unmount } = renderSetupPage(checklistPage);
    const held = await button("Finish setup");
    expect(held).toHaveAttribute("aria-disabled", "true");
    expect(held).toHaveAccessibleDescription("Finish the required steps first");
    unmount();
    withSetup("setupRequiredDone");
    renderSetupPage(checklistPage);
    expect(
      await screen.findByRole("link", { name: "Finish setup" }),
    ).toHaveAttribute("href", `${W}/setup/complete`);
    expect(
      screen.getByText("North region · 4 of 6 steps done"),
    ).toBeInTheDocument();
  });

  it("B5 explains a step the role cannot open", async () => {
    setSetupPage({ rolePreset: "workspace_admin" });
    const { user } = renderSetupPage(checklistPage);
    const name = "Start Invite the team";
    const start = await button(name);
    expect(start).toHaveAttribute("aria-disabled", "true");
    expect(start).not.toHaveAttribute("disabled");
    expect(start).toHaveAccessibleDescription(
      "Organisation admins can do this step",
    );
    await act(async () => {
      await preloadTooltip();
    });
    await user.hover(screen.getByRole("button", { name }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Organisation admins can do this step",
    );
    screen.getByRole("button", { name }).focus();
    expect(screen.getByRole("button", { name })).toHaveFocus();
  });

  it("B5 shows the ready banner once after creating the workspace", async () => {
    const onUrlUpdate = vi.fn();
    const { unmount } = renderSetupPage(checklistPage, {
      search: "?created=1",
      onUrlUpdate,
    });
    const banner = await screen.findByText("North region is ready.");
    expect(banner.closest("[role=status]")).toHaveTextContent(
      "North region is ready. Start with the required steps.",
    );
    await vi.waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("");
    await stepCard("Connect data");
    expect(screen.getByText("North region is ready.")).toBeInTheDocument();
    unmount();
    renderSetupPage(checklistPage);
    await stepCard("Connect data");
    expect(screen.queryByText("North region is ready.")).toBeNull();
  });

  it("B5 marks steps it could not check", async () => {
    setSetupPage({ scenario: "partial" });
    renderSetupPage(checklistPage);
    const card = await stepCard("Invite the team");
    expect(card.getByText("—")).toBeInTheDocument();
    expect(card.getByText("Couldn't check this step")).toBeInTheDocument();
    expect(
      card.getByRole("link", { name: "Open Invite the team" }),
    ).toHaveAttribute("href", `${W}/setup/invitations?from=setup`);
    expect(
      screen.getByText("Some steps couldn't be checked."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("They show a dash; the rest is current."),
    ).toBeInTheDocument();
    expect(
      (await stepCard("Connect data")).getByText("Done"),
    ).toBeInTheDocument();
  });

  it("B5 shows no step warning when only the mailbox was not read", async () => {
    withSetup("setupMailboxUnread");
    renderSetupPage(checklistPage);
    await stepCard("Connect data");
    expect(screen.queryByText("Some steps couldn't be checked.")).toBeNull();
    expect(screen.getByText("Couldn't load the mailbox")).toBeInTheDocument();
  });
});
// B5's steps (AC1, AC2, AC5 to AC7, AC9): their order, states, links and reasons, the ready banner, and what could not be checked.
