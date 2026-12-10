import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { domAnimation, LazyMotion, MotionGlobalConfig } from "motion/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { PageNavigationProvider } from "@/lib/frame";
import { hrefFor } from "@/lib/navigation";
import { replaceDocument } from "@/lib/navigation/full-load";
import {
  SessionProvider,
  useSessionActions,
  useSessionStatus,
} from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { PageError } from "./page-error";
import { PageTransition } from "./page-transition";
import { SessionGate } from "./session-gate";

MotionGlobalConfig.skipAnimations = true;

const route = vi.hoisted(() => ({ pathname: "/w/a/home", replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useRouter: () => ({ replace: route.replace }),
}));

vi.mock(import("@/lib/navigation/full-load"), async (importOriginal) => ({
  ...(await importOriginal()),
  replaceDocument: vi.fn(),
}));

const words = {
  title: "Couldn't show this page",
  description: "Something went wrong while showing it. Nothing was lost.",
  reference: "Reference {traceId}",
  retry: "Retry",
};

function SignOutButton() {
  const { signOut } = useSessionActions();
  const { status } = useSessionStatus();
  if (status !== "ready") return null;
  return (
    <button type="button" onClick={() => void signOut()}>
      {"Sign out"}
    </button>
  );
}

const motion = (children: ReactNode) => (
  <LazyMotion features={domAnimation} strict>
    <PageNavigationProvider>{children}</PageNavigationProvider>
  </LazyMotion>
);

beforeEach(() => {
  route.pathname = "/w/a/home";
  route.replace.mockReset();
  vi.mocked(replaceDocument).mockClear();
});

describe("C1 page transition, page error and session gate (C1 §8, §11)", () => {
  it("C1 animates the page change without moving the frame: a new page mounts a new layer", () => {
    const { container, rerender } = render(
      motion(<PageTransition>{"Home"}</PageTransition>),
    );
    const first = container.firstElementChild;
    route.pathname = "/w/a/approvals";
    rerender(motion(<PageTransition>{"Approvals"}</PageTransition>));
    expect(container.firstElementChild).not.toBe(first);
    expect(container.firstElementChild?.className).toContain("gap-page-region");
  });

  it("C1 keeps navigation working when a page fails: the error card with its reference", async () => {
    const retry = vi.fn();
    render(
      <PageError
        error={appError("defect", { traceId: "abc123" })}
        retry={retry}
        words={words}
      />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Couldn't show this page");
    expect(alert).toHaveTextContent("Reference abc123");
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("opens A1 once the person signs out, and leaves other endings to O14", async () => {
    const fake = fakeSession(meFixtures.managerV1);
    const ui = (
      <SessionProvider service={fake.service}>
        <SessionGate>{"Page"}</SessionGate>
        <SignOutButton />
      </SessionProvider>
    );
    render(ui);
    await screen.findByRole("button", { name: "Sign out" });
    expect(replaceDocument).not.toHaveBeenCalled();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() =>
      expect(replaceDocument).toHaveBeenCalledWith(hrefFor("auth.signIn")),
    );
    expect(route.replace).not.toHaveBeenCalled();
  });
});
// Unit tests of the page change's new layer, the page error card, and the session gate's way to A1 after signing out.
