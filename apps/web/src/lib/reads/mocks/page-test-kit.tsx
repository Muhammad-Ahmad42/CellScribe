import { readFileSync } from "node:fs";
import { join } from "node:path";

import { act, render, screen } from "@testing-library/react";
import { type ReactElement, type ReactNode, useState } from "react";
import { vi } from "vitest";

import type { Capability } from "@/config/capabilities";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider, useMe } from "@/lib/session";
import { sessionService } from "@/lib/session/services";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

export const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const REFERENCE_NOW = "2026-11-18T05:40:00Z";

const FOLDED_MS = 300;

export function readMessages(name: string): unknown {
  const file = join(process.cwd(), "messages", "en", `${name}.json`);
  return JSON.parse(readFileSync(file, "utf8"));
}

export function holdReferenceMorning() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(REFERENCE_NOW));
}

export function holdWithout(capability: Capability) {
  const getMe = sessionService.getMe;
  vi.spyOn(sessionService, "getMe").mockImplementation(async () => {
    const snapshot = await getMe();
    const workspaces = snapshot.me.workspaces.map((each) => ({
      ...each,
      capabilities: each.capabilities.filter((held) => held !== capability),
    }));
    return { ...snapshot, me: { ...snapshot.me, workspaces } };
  });
}

function SessionMark() {
  return useMe() ? <output data-testid="session-ready" /> : null;
}

export function renderInPage(ui: ReactElement) {
  return render(
    <SessionProvider>
      <ToastProvider>
        <StoreRegistryProvider scope={WS}>
          <SessionScopeProvider scope={{ workspaceId: WS }}>
            <EventsProvider workspaceId={WS}>
              <SessionMark />
              <div data-testid="page">{ui}</div>
            </EventsProvider>
          </SessionScopeProvider>
        </StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
}

export async function settled() {
  await screen.findByTestId("session-ready");
  await act(() => new Promise((done) => setTimeout(done, FOLDED_MS)));
  return screen.getByTestId("page");
}

export function Toggled({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true);
  return (
    <>
      <button
        type="button"
        aria-label="toggle"
        onClick={() => setShown(!shown)}
      />
      {shown ? children : null}
    </>
  );
}
// Test kit for a page's parts: a frame's providers, the reference morning, a missing permission, a settled wait and a toggle.
