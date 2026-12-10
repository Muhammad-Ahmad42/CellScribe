import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LIMIT_MS } from "@/config/session";
import {
  NO_PUBLIC_SETTINGS,
  PublicSettingsProvider,
  SessionProvider,
  SessionScopeProvider,
} from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { ToastProvider } from "@/lib/toasts";

import { DeferredTooltip, preloadTooltip } from "./deferred-tooltip";
import { HelpMenuSlot } from "./help-menu-slot";
import { helpMenuWords } from "./help-menu-words";
import { messagesOf } from "./message-test-kit";
import { renderOverlay } from "./overlay-test-kit";
import { SessionEndingGate } from "./session-ending-gate";
import { sessionEndingWords } from "./session-ending-words";

const route = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

const shell = messagesOf("shell");
const endingWords = sessionEndingWords(shell, messagesOf("states"));

function inSession(ui: React.ReactElement, secondsLeft = 30 * 60) {
  const fake = fakeSession(meFixtures.twoWorkspaces);
  const now = Date.now();
  const initial = {
    status: "ready" as const,
    me: meFixtures.twoWorkspaces,
    expiresAt: now + secondsLeft * 1000,
    limitAt: now + LIMIT_MS,
    now,
  };
  return renderOverlay(
    <SessionProvider service={fake.service} initial={initial}>
      <PublicSettingsProvider
        service={{ getPublicSettings: async () => NO_PUBLIC_SETTINGS }}
      >
        <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
          <ToastProvider>{ui}</ToastProvider>
        </SessionScopeProvider>
      </PublicSettingsProvider>
    </SessionProvider>,
  );
}

beforeEach(() => route.replace.mockClear());

describe("Overlays loaded on demand (P147)", () => {
  it("O4 shows its plain button closed, then loads and opens on the first press", async () => {
    const user = userEvent.setup();
    inSession(
      <HelpMenuSlot words={helpMenuWords(shell)} failed="menu failed" />,
    );
    const help = screen.getByRole("button", { name: "Help" });
    expect(help).toHaveAttribute("aria-expanded", "false");
    expect(help).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(help);
    expect(
      await screen.findByRole("dialog", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("O14 loads its dialog only near the session's end", async () => {
    inSession(<SessionEndingGate words={endingWords} />);
    await act(async () => undefined);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("O14 opens at the warning once its code is in", async () => {
    inSession(<SessionEndingGate words={endingWords} />, 100);
    expect(
      await screen.findByRole("alertdialog", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("does not replace a trigger in the middle of its press", async () => {
    vi.resetModules();
    const fresh = await import("./deferred-tooltip");
    inSession(
      <fresh.DeferredTooltip content="Reports">
        <a href="#reports">{"Reports"}</a>
      </fresh.DeferredTooltip>,
    );
    const before = screen.getByRole("link", { name: "Reports" });
    const press = (name: string) =>
      act(() => {
        const details = { pointerId: 1, buttons: 1 };
        window.dispatchEvent(Object.assign(new Event(name), details));
      });
    press("pointerdown");
    await act(async () => {
      await fresh.preloadTooltip();
    });
    expect(screen.getByRole("link", { name: "Reports" })).toBe(before);
    press("pointerup");
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Reports" })).not.toBe(before),
    );
  });

  it("opens nothing on a trigger that focus has left while its tooltip loads", async () => {
    vi.resetModules();
    const fresh = await import("./deferred-tooltip");
    inSession(
      <>
        <fresh.DeferredTooltip content="All reports">
          <a href="#reports">{"Reports"}</a>
        </fresh.DeferredTooltip>
        <fresh.DeferredTooltip content="All changes">
          <a href="#changes">{"Changes"}</a>
        </fresh.DeferredTooltip>
      </>,
    );
    const link = (name: string) => screen.getByRole("link", { name });
    const before = link("Changes");
    const loaded = fresh.preloadTooltip().then(() => before.focus());
    act(() => link("Reports").focus());
    await act(async () => {
      await loaded;
    });
    await waitFor(() => expect(link("Changes")).not.toBe(before));
    expect(link("Changes")).toHaveFocus();
    expect(screen.queryByText("All reports")).toBeNull();
  });

  it("keeps focus on a trigger when its tooltip loads under it", async () => {
    inSession(
      <DeferredTooltip content="Reports">
        <a href="#reports">{"Reports"}</a>
      </DeferredTooltip>,
    );
    act(() => screen.getByRole("link", { name: "Reports" }).focus());
    await act(async () => {
      await preloadTooltip();
    });
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Reports" })).toHaveFocus(),
    );
  });
});
// Unit tests of the overlays loaded on demand: O4's plain trigger, O14 near the end only, and a tooltip keeping its trigger's focus.
