import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type Me, SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { AccessDenied } from "./access-denied";
import { testAccessWords } from "./access-test-kit";
import { NoMembershipCard } from "./no-membership-card";
import { PageNotFound } from "./page-not-found";

const router = vi.hoisted(() => ({ push: vi.fn(), pathname: "/" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: router.push, replace: vi.fn() }),
  usePathname: () => router.pathname,
}));

const words = testAccessWords();
const north = { workspaceId: NORTH.id };

function inSession(ui: ReactElement, me: Me = meFixtures.twoWorkspaces) {
  const fake = fakeSession(me);
  return render(<SessionProvider service={fake.service}>{ui}</SessionProvider>);
}

beforeEach(() => {
  router.push.mockClear();
  router.pathname = `/w/${NORTH.id}/unknown`;
});

describe("A8 access denied", () => {
  it("A8 falls back when roles are missing: the page, the workspace and your admin", async () => {
    inSession(<AccessDenied words={words} page="Approvals" scope={north} />);
    expect(
      await screen.findByText(
        "You don't have access to Approvals in North region.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ask your admin to give you access."),
    ).toBeVisible();
  });

  it("A8 names the roles it needs, and shows required roles as text without comparing them", async () => {
    const { rerender } = inSession(
      <AccessDenied
        words={words}
        page="Approvals"
        scope={north}
        roles={["Regional lead"]}
        admin="Dana"
      />,
    );
    expect(
      await screen.findByText(
        "Opening Approvals needs the Regional lead role in North region.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Ask Dana to give you access.")).toBeVisible();
    const fake = fakeSession(meFixtures.twoWorkspaces);
    rerender(
      <SessionProvider service={fake.service}>
        <AccessDenied
          words={words}
          page="Approvals"
          scope={north}
          roles={["Reviewer", "Manager"]}
        />
      </SessionProvider>,
    );
    expect(
      await screen.findByText(
        "Opening Approvals needs one of these roles in North region: Reviewer, Manager.",
      ),
    ).toBeInTheDocument();
  });

  it("A8 switches workspace through B4 and links to roles and permissions", async () => {
    inSession(<AccessDenied words={words} page="Approvals" scope={north} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Switch workspace" }),
    );
    expect(router.push).toHaveBeenLastCalledWith("/workspaces");
    await userEvent.click(
      screen.getByRole("button", { name: "See what each role can do" }),
    );
    expect(router.push).toHaveBeenLastCalledWith(
      `/org/${ORGANISATION.id}/roles`,
    );
  });

  it("A8 moves focus to the heading and names the document", async () => {
    inSession(<AccessDenied words={words} scope={north} />);
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "You can't open this page",
    });
    expect(heading).toHaveFocus();
    expect(document.title).toBe("Access denied · CellScribe");
    expect(await screen.findByText(/this page in North region/)).toBeVisible();
  });

  it("A8 leaves out Switch workspace with no membership", async () => {
    inSession(
      <AccessDenied
        words={words}
        scope={{ organisationId: ORGANISATION.id }}
      />,
      meFixtures.orgAdminNoMembership,
    );
    expect(await screen.findByText(/in Sample Telecom\./)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Switch workspace" }),
    ).toBeNull();
  });

  it("A8 offers sign out when there is no membership", async () => {
    const onSignOut = vi.fn();
    render(<NoMembershipCard words={words} onSignOut={onSignOut} />);
    expect(
      screen.getByRole("heading", { name: "You're not in a workspace yet" }),
    ).toHaveFocus();
    expect(screen.getByText("Ask your admin to add you.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});

describe("A9 page not found", () => {
  it("A9 shows the address that was tried, focuses its heading and leads to Home", () => {
    inSession(<PageNotFound words={words} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toHaveFocus();
    expect(screen.getByText(router.pathname)).toBeVisible();
    expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(document.title).toBe("Page not found · CellScribe");
  });

  it("A9 offers the workspace list with several memberships, and not with one", async () => {
    const { unmount } = inSession(<PageNotFound words={words} />);
    expect(
      await screen.findByRole("link", { name: "Choose a workspace" }),
    ).toHaveAttribute("href", "/workspaces");
    unmount();
    inSession(<PageNotFound words={words} />, meFixtures.orgAdmin);
    await screen.findByText(router.pathname);
    expect(
      screen.queryByRole("link", { name: "Choose a workspace" }),
    ).toBeNull();
  });

  it("A9 signed out shows the card layout, with the logo in place of the circle", () => {
    inSession(<PageNotFound words={words} form="card" />);
    const card = screen.getByRole("region", { name: "Page not found" });
    expect(card.querySelector("svg")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to Home" })).toBeVisible();
  });
});
// Tests A8 and A9 in place: their copy and fallbacks, roles as text, the actions, focus, document titles and the card form.
