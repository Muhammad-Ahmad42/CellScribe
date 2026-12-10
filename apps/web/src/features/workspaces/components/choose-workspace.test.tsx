import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";
import { lastWorkspaceCookie } from "@/lib/navigation";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";
import { deferred } from "@/lib/session/mocks/session-test-kit";

import { openWorkspace } from "../lib/full-load";
import { renderBare, setupWords as words } from "../mocks/setup-test-kit";
import { ChooseWorkspaceCard } from "./choose-workspace-card";

vi.mock("next/navigation", () => ({
  useParams: () => ({}),
  usePathname: () => "/workspaces",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock(import("../lib/full-load"), () => ({ openWorkspace: vi.fn() }));

const card = (
  <ChooseWorkspaceCard
    words={words.choose}
    common={words.common}
    access={words.access}
  />
);

const clearCookie = () => {
  document.cookie = "cellscribe-last-workspace=; Max-Age=0; Path=/";
};

beforeEach(() => {
  clearCookie();
  vi.mocked(openWorkspace).mockClear();
});
afterEach(() => {
  clearCookie();
  setMockControls(DEFAULT_CONTROLS);
});

describe("B4 choose workspace (B4 §8)", () => {
  it("B4 lists the workspaces and the role in each", async () => {
    renderBare(card, meFixtures.twoWorkspaces);
    const list = await screen.findByRole("list", { name: "Workspaces" });
    const rows = within(list).getAllByRole("link");
    expect(rows[0]).toHaveTextContent(/North region.*Manager/);
    expect(rows[1]).toHaveTextContent(/South region.*Viewer/);
    expect(rows).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Choose a workspace",
    );
    expect(
      screen.getByText("Open the workspace you want to work in."),
    ).toBeVisible();
  });

  it("B4 marks the last workspace visited", async () => {
    document.cookie = lastWorkspaceCookie(SOUTH.id, "http:");
    renderBare(card, meFixtures.twoWorkspaces);
    expect(
      await screen.findByRole("link", {
        name: /South region.*Viewer.*Last visited/,
      }),
    ).toBeVisible();
    expect(screen.getAllByText("Last visited")).toHaveLength(1);
  });

  it("B4 shows no mark for a missing or unknown cookie", async () => {
    document.cookie = lastWorkspaceCookie(
      "019a6f99-0000-7000-8000-000000000000",
      "http:",
    );
    renderBare(card, meFixtures.twoWorkspaces);
    await screen.findByRole("list", { name: "Workspaces" });
    expect(screen.queryByText("Last visited")).not.toBeInTheDocument();
  });

  it("B4 opens a workspace at its start route", async () => {
    const { user } = renderBare(card, meFixtures.twoWorkspaces);
    await user.click(
      await screen.findByRole("link", { name: /South region.*Viewer/ }),
    );
    expect(openWorkspace).toHaveBeenCalledWith(SOUTH.id, `/w/${SOUTH.id}`);
  });

  it("B4 lists memberships only", async () => {
    renderBare(card, meFixtures.orgAdmin);
    const rows = await screen.findAllByRole("link");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveAttribute("href", `/w/${NORTH.id}`);
  });

  it("B4 shows a single workspace without redirecting", async () => {
    renderBare(card, meFixtures.oneWorkspace);
    expect(await screen.findAllByRole("link")).toHaveLength(1);
    expect(openWorkspace).not.toHaveBeenCalled();
  });

  it("B4 empty state for a person with no membership", async () => {
    renderBare(card, meFixtures.noMembership);
    expect(
      await screen.findByRole("heading", {
        name: "You're not in a workspace yet",
      }),
    ).toBeVisible();
    expect(screen.getByText("Ask your admin to add you to one.")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Manage workspaces" }),
    ).toBeNull();
  });

  it("B4 offers Manage workspaces to an organisation admin with no membership", async () => {
    renderBare(card, meFixtures.orgAdminNoMembership);
    expect(
      await screen.findByText(
        "You can see your organisation's workspaces and add yourself to one.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Manage workspaces" }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/org\/.+\/workspaces$/));
  });

  it("B4 shows loading and error states", async () => {
    const waiting = deferred<never>();
    const first = renderBare(card, meFixtures.twoWorkspaces, (fake) => {
      fake.service.getMe.mockReturnValueOnce(waiting.promise);
    });
    expect(
      screen.getByRole("list", { name: "Loading your workspaces" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Choose a workspace",
    );
    expect(first.fake.service.getMe).toHaveBeenCalled();
  });

  it("B4 retries after an error", async () => {
    const { user } = renderBare(card, meFixtures.twoWorkspaces, (fake) => {
      fake.service.getMe.mockRejectedValueOnce(problemFixtures.timeout);
    });
    expect(
      await screen.findByText("Couldn't load your workspaces"),
    ).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The request timed out. Nothing was lost.",
    );
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("list", { name: "Workspaces" }),
    ).toBeVisible();
  });

  it("B4 shows the role as display text", async () => {
    const odd = {
      ...meFixtures.oneWorkspace,
      workspaces: meFixtures.oneWorkspace.workspaces.map((each) => ({
        ...each,
        role: "Ops lead (EMEA) <b>",
      })),
    };
    renderBare(card, odd);
    expect(await screen.findByText("Ops lead (EMEA) <b>")).toBeVisible();
  });

  it("B4 shows the sign-out failure", async () => {
    const { fake, user } = renderBare(card, meFixtures.twoWorkspaces);
    await screen.findByRole("list", { name: "Workspaces" });
    fake.service.signOut.mockRejectedValueOnce(new Error("down"));
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't sign you out. Try again.",
    );
  });
});
// B4's acceptance criteria 1 to 7 and 9 (B4 §13): the list, the last visited mark, opening, the empty states, loading, error and role text.
