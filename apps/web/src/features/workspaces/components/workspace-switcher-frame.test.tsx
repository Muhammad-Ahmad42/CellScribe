import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AppShell } from "@/components/layout/app-shell";
import {
  renderInSession,
  testFrameWords,
} from "@/components/layout/frame/frame-test-kit";
import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { LAST_WORKSPACE_COOKIE } from "@/lib/navigation";
import type { Me, SessionScope } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { openWorkspace } from "../lib/full-load";
import { switcherWords, triggers } from "../mocks/switcher-test-kit";
import { WorkspaceSwitcherSlot } from "./workspace-switcher-slot";

const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock(import("../lib/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  openWorkspace: vi.fn(),
}));

const words = testFrameWords();

beforeAll(async () => {
  await preloadTooltip();
});

function inFrame(me: Me, pathname: string, scope?: SessionScope) {
  route.pathname = pathname;
  renderInSession(
    <AppShell
      words={words}
      slots={{
        switcher: (
          <WorkspaceSwitcherSlot words={switcherWords} failed="menu failed" />
        ),
      }}
    >
      <p>{"Page"}</p>
    </AppShell>,
    { service: fakeSession(me).service, ...(scope ? { scope } : {}) },
  );
}

async function choose(trigger: string, item: string | RegExp) {
  const user = userEvent.setup();
  await user.click((await triggers(trigger)).button);
  const menu = await screen.findByRole("menu", { name: "Workspaces" });
  await user.click(within(menu).getByRole("menuitemradio", { name: item }));
}

beforeEach(() => vi.mocked(openWorkspace).mockClear());
afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("O1 inside the frame, outside the frame's scope (O1 AC4, C1 §4.5)", () => {
  it("O1 opens the last workspace's start route from an account page", async () => {
    document.cookie = `${LAST_WORKSPACE_COOKIE}=${SOUTH.id}; Path=/`;
    inFrame(meFixtures.twoWorkspaces, "/account/profile");
    await choose("South region, switch workspace", "South region, Viewer");
    expect(openWorkspace).toHaveBeenCalledWith(SOUTH.id, `/w/${SOUTH.id}`);
  });

  it("O1 opens the current workspace from an organisation page", async () => {
    inFrame(meFixtures.orgAdmin, `/org/${ORGANISATION.id}/workspaces`, {
      organisationId: ORGANISATION.id,
    });
    await choose("North region, switch workspace", /^North region/);
    expect(openWorkspace).toHaveBeenCalledWith(NORTH.id, `/w/${NORTH.id}`);
  });

  it("O1 manages the workspaces of the page's own organisation", async () => {
    const admin = meFixtures.orgAdminNoMembership;
    const [own] = admin.organisations;
    const other = { ...own!, id: "019a6e81-0000-7000-8000-000000000001" };
    const me = { ...admin, organisations: [other, own!] };
    inFrame(me, `/org/${ORGANISATION.id}/roles`, {
      organisationId: ORGANISATION.id,
    });
    const user = userEvent.setup();
    await user.click(
      (await triggers("Sample Telecom, switch workspace")).button,
    );
    const menu = await screen.findByRole("menu", { name: "Workspaces" });
    expect(
      within(menu).getByRole("menuitem", { name: "Manage workspaces" }),
    ).toHaveAttribute("href", `/org/${ORGANISATION.id}/workspaces`);
  });
});
// Tests O1 mounted in the frame on account and organisation pages: the current workspace opens, and "manage" names the page's organisation.
