import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppShell } from "@/components/layout/app-shell";
import {
  EventsProvider,
  type LiveEventSource,
  type StreamHandlers,
} from "@/lib/realtime";
import { PAUSE_AFTER_MS } from "@/lib/realtime/timers";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { renderInSession, testFrameWords } from "./frame-test-kit";

const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testFrameWords();
const stream: { handlers: StreamHandlers | null } = { handlers: null };
const source: LiveEventSource = {
  open(_, handlers) {
    stream.handlers = handlers;
    return () => undefined;
  },
};

function frame() {
  const fake = fakeSession(meFixtures.mvpRelease);
  return renderInSession(
    <EventsProvider workspaceId={NORTH.id} source={source}>
      <AppShell words={words}>
        <p>{"Page"}</p>
      </AppShell>
    </EventsProvider>,
    { service: fake.service, scope: { workspaceId: NORTH.id } },
  );
}

beforeEach(() => {
  route.pathname = `/w/${NORTH.id}/analyses`;
  stream.handlers = null;
});

describe("C1 menus, tooltips and the paused pill (C1 §8, §10, §12)", () => {
  it("C1 menu sheet traps focus and returns it on close", async () => {
    const user = userEvent.setup();
    frame();
    const open = await screen.findByRole("button", { name: "Open the menu" });
    await user.click(open);
    const sheet = await screen.findByRole(
      "dialog",
      { name: "Menu" },
      { timeout: 5000 },
    );
    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(
      within(sheet).getByRole("button", { name: "Close the menu" }),
    ).toHaveFocus();
    const nav = within(sheet).getByRole("navigation", { name: "Main" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual([
      "Home",
      "Analyses",
      "Approvals",
      "Email agent",
      "Reports",
      "Settings",
    ]);
    expect(within(nav).getByRole("link", { name: "Analyses" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Open the menu" })).toHaveFocus();
  });

  it("C1 menu sheet closes on a choice", async () => {
    const user = userEvent.setup();
    frame();
    await user.click(await screen.findByRole("button", { name: "More" }));
    const sheet = await screen.findByRole(
      "dialog",
      { name: "Menu" },
      { timeout: 5000 },
    );
    const links = within(sheet).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Analyses",
      "Email agent",
      "Settings",
    ]);
    const stay = (event: MouseEvent) => event.preventDefault();
    document.addEventListener("click", stay);
    await user.click(within(sheet).getByRole("link", { name: "Settings" }));
    document.removeEventListener("click", stay);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("C1 names each icon of the icon rail in a tooltip", async () => {
    const user = userEvent.setup();
    frame();
    const [, icons] = await waitFor(() => {
      const found = screen.getAllByRole("navigation", { name: "Main" });
      expect(
        within(found[1] as HTMLElement).getAllByRole("link").length,
      ).toBeGreaterThan(1);
      return found;
    });
    const reports = within(icons as HTMLElement).getByRole("link", {
      name: "Reports",
    });
    await user.hover(reports);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Reports");
  });

  describe("after the stream drops", () => {
    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
    afterEach(() => vi.useRealTimers());

    it("C1 shows live updates paused after the stream drops, and announces it", async () => {
      frame();
      await screen.findAllByRole("link", { name: /^Home$/ });
      act(() => stream.handlers?.onOpen());
      act(() => stream.handlers?.onDrop());
      await act(async () => {
        await vi.advanceTimersByTimeAsync(PAUSE_AFTER_MS);
      });
      expect(screen.getAllByText("Live updates paused")).toHaveLength(2);
      expect(screen.getByRole("status")).toHaveTextContent(
        "Counts may be out of date until CellScribe reconnects.",
      );
      act(() => stream.handlers?.onOpen());
      await waitFor(() =>
        expect(screen.queryByText("Live updates paused")).toBeNull(),
      );
      expect(screen.getByRole("status")).toHaveTextContent(
        "Live updates are back.",
      );
    });
  });
});
// Unit tests of the frame's menus: the tablet and phone sheets, the icon rail's tooltips, and the paused pill with its announcements.
