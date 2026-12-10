import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { appError } from "@/lib/errors";
import { LAST_WORKSPACE_COOKIE } from "@/lib/navigation";
import { replaceDocument } from "@/lib/navigation/full-load";
import { type Me, SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { ToastProvider } from "@/lib/toasts";

import { AreaRedirect } from "./area-redirect";
import { StartRedirect } from "./start-redirect";

const route = vi.hoisted(() => ({
  params: {} as Record<string, string>,
  search: "",
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => route.params,
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(route.search),
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

const words = testAccessWords();
const FAILED = "Couldn't sign you out. Try again.";
const ARRIVAL = {
  joined: "You joined {workspace}",
  passwordSaved: "New password saved",
};
const start = (
  <StartRedirect words={words} signOutFailed={FAILED} arrival={ARRIVAL} />
);

function inSession(ui: ReactElement, me: Me) {
  const fake = fakeSession(me);
  render(
    <SessionProvider service={fake.service}>
      <ToastProvider>{ui}</ToastProvider>
    </SessionProvider>,
  );
  return fake;
}

const withoutAdmin = (me: Me): Me => ({
  ...me,
  organisations: me.organisations.map((each) => ({ ...each, is_admin: false })),
});

beforeEach(() => {
  route.params = {};
  route.replace.mockClear();
  vi.mocked(replaceDocument).mockClear();
});

afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("the start page at / (06 §3.3)", () => {
  it("A9 goes to the start page of the last workspace", async () => {
    document.cookie = `${LAST_WORKSPACE_COOKIE}=${SOUTH.id}; Path=/`;
    inSession(start, meFixtures.twoWorkspaces);
    expect(
      screen.getByRole("status", { name: "Opening your workspace" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(`/w/${SOUTH.id}`),
    );
  });

  it("A9 falls back to the first workspace", async () => {
    inSession(start, meFixtures.twoWorkspaces);
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(`/w/${NORTH.id}`),
    );
  });

  it("A8 shows at the root for a person with no membership, and B1 opens for an organisation admin", async () => {
    inSession(start, meFixtures.orgAdminNoMembership);
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(
        `/org/${ORGANISATION.id}/setup`,
      ),
    );
    route.replace.mockClear();
    const fake = inSession(
      start,
      withoutAdmin(meFixtures.orgAdminNoMembership),
    );
    expect(
      await screen.findByRole("heading", {
        name: "You're not in a workspace yet",
      }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(fake.service.signOut).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith("/sign-in"),
    );
    expect(route.replace).not.toHaveBeenCalled();
  });

  it("A8 at the root says so when signing out fails, and stays", async () => {
    const fake = inSession(
      start,
      withoutAdmin(meFixtures.orgAdminNoMembership),
    );
    fake.service.signOut.mockRejectedValue(appError("unavailable"));
    await userEvent.click(
      await screen.findByRole("button", { name: "Sign out" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(FAILED);
    expect(replaceDocument).not.toHaveBeenCalled();
  });
});

describe("C1 opens Settings at its first allowed page from a bare address (06 §3.3)", () => {
  it("opens J6 for a manager and J1 for a care agent from /w/…/settings", async () => {
    route.params = { workspaceId: NORTH.id };
    inSession(
      <AreaRedirect area="settings" words={words} />,
      meFixtures.managerV1,
    );
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(
        `/w/${NORTH.id}/settings/general`,
      ),
    );
    inSession(
      <AreaRedirect area="settings" words={words} />,
      meFixtures.careAgent,
    );
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith("/account/profile"),
    );
  });

  it("opens B2 with from=settings for an organisation admin at /org/…", async () => {
    route.params = { organisationId: ORGANISATION.id };
    inSession(
      <AreaRedirect area="settings" section="organisation" words={words} />,
      meFixtures.orgAdminNoMembership,
    );
    await waitFor(() =>
      expect(route.replace).toHaveBeenCalledWith(
        `/org/${ORGANISATION.id}/setup/organisation?from=settings`,
      ),
    );
  });

  it("shows A9 for a workspace that is not a membership", async () => {
    route.params = { workspaceId: "ws-unknown" };
    inSession(
      <AreaRedirect area="settings" words={words} />,
      meFixtures.managerV1,
    );
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(route.replace).not.toHaveBeenCalled();
  });
});
// Tests / and the bare settings addresses: the last or first workspace, B1, A8 with Sign out, first allowed pages and A9.
