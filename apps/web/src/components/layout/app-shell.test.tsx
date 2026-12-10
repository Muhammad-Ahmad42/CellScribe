import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CountView } from "@/lib/counts";
import { appError } from "@/lib/errors";
import { useReportFrameCount } from "@/lib/frame";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { deferred, fakeSession } from "@/lib/session/mocks/session-test-kit";

import { AppShell } from "./app-shell";
import { renderInSession, testFrameWords } from "./frame/frame-test-kit";

const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testFrameWords();
const some = (count: number): CountView => ({ kind: "some", count });

function Feed({
  approvals,
  unread,
}: {
  approvals: CountView;
  unread: CountView;
}) {
  const report = useReportFrameCount();
  useEffect(() => {
    report("approvals", approvals);
    report("unread", unread);
  }, [report, approvals, unread]);
  return null;
}

function shell(approvals: CountView = some(3), unread: CountView = some(2)) {
  const fake = fakeSession(meFixtures.managerV1);
  const view = (a: CountView, u: CountView) => (
    <AppShell words={words} counts={<Feed approvals={a} unread={u} />}>
      <p>{"Page"}</p>
    </AppShell>
  );
  const result = renderInSession(view(approvals, unread), {
    service: fake.service,
    scope: { workspaceId: NORTH.id },
  });
  return {
    ...result,
    fake,
    again: (a: CountView, u: CountView) => result.rerender(view(a, u)),
  };
}

const rails = () => screen.getAllByRole("navigation", { name: "Main" });

async function loaded() {
  await screen.findAllByRole("link", { name: /^Home$/ });
  return rails();
}

beforeEach(() => {
  route.pathname = `/w/${NORTH.id}/approvals`;
});

describe("C1 app frame (C1 §4, §8, §12)", () => {
  it("C1 exposes banner, navigation and main landmarks, one form per width", async () => {
    shell();
    expect(await screen.findByText("Page")).toBeInTheDocument();
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    const [full, icons, tablet, bottom] = rails();
    expect(full?.className).toContain("desktop:flex");
    expect(icons?.className).toContain("laptop:flex");
    expect(icons?.className).toContain("desktop:hidden");
    expect(tablet?.className).toContain("tablet:flex");
    expect(tablet?.className).toContain("laptop:hidden");
    expect(
      within(tablet as HTMLElement).getByRole("button", {
        name: "Open the menu",
      }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(bottom?.className).toContain("tablet:hidden");
  });

  it("C1 skip link moves focus to the main content", async () => {
    const user = userEvent.setup();
    shell();
    await screen.findAllByRole("link", { name: "Home" });
    await user.tab();
    const skip = screen.getByRole("link", { name: "Skip to main content" });
    expect(skip).toHaveFocus();
    await user.click(skip);
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("C1 marks the current area and shows the approvals count", async () => {
    shell();
    const [full] = await loaded();
    const approvals = await within(full as HTMLElement).findByRole("link", {
      name: "Approvals, 3 waiting for you",
    });
    expect(approvals).toHaveAttribute("aria-current", "page");
    expect(within(approvals).getByText("3")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(
      within(full as HTMLElement).getByRole("link", { name: "Home" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("C1 shows 99+ above 99 and nothing at 0", async () => {
    const { again } = shell(some(120));
    expect(await screen.findAllByText("99+")).not.toHaveLength(0);
    again({ kind: "none" }, some(2));
    await waitFor(() => expect(screen.queryByText("99+")).toBeNull());
    const [full] = rails();
    expect(
      within(full as HTMLElement).getByRole("link", { name: "Approvals" }),
    ).toBeInTheDocument();
  });

  it("C1 shows a dash when a count fails, and the bell says so", async () => {
    shell({ kind: "error" }, { kind: "error" });
    const [full] = await loaded();
    const approvals = await within(full as HTMLElement).findByRole("link", {
      name: "Approvals, count not loaded",
    });
    expect(within(approvals).getByText("–")).toBeInTheDocument();
    const bell = screen.getByRole("button", {
      name: "Notifications, unread count not loaded",
    });
    expect(bell.querySelector(".bg-critical")).toBeNull();
  });

  it("C1 names the bell with the unread count, with its dot", async () => {
    const { again } = shell();
    const bell = await screen.findByRole("button", {
      name: "Notifications, 2 unread",
    });
    expect(bell.querySelector(".bg-critical")).not.toBeNull();
    again(some(3), { kind: "none" });
    expect(
      await screen.findByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
  });

  it("C1 refreshes and announces a count only after the first load", async () => {
    const { again } = shell();
    await screen.findAllByText("3");
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("");
    again(some(4), some(2));
    await waitFor(() =>
      expect(region).toHaveTextContent("4 approvals waiting for you"),
    );
    again(some(4), some(1));
    await waitFor(() =>
      expect(region).toHaveTextContent("1 unread notification"),
    );
  });

  it("C1 shows its loading state with aria-busy while /v1/me loads", () => {
    const fake = fakeSession(meFixtures.managerV1);
    fake.service.getMe.mockImplementation(() => deferred<never>().promise);
    renderInSession(
      <AppShell words={words}>
        <p>{"Page"}</p>
      </AppShell>,
      { service: fake.service, scope: { workspaceId: NORTH.id } },
    );
    expect(screen.getByRole("banner")).toHaveAttribute("aria-busy", "true");
    expect(rails()[0]).toHaveAttribute("aria-busy", "true");
  });

  it("C1 shows its error state with Retry and Sign out when /v1/me fails", async () => {
    const user = userEvent.setup();
    const fake = fakeSession(meFixtures.managerV1);
    fake.service.getMe.mockRejectedValue(
      appError("unavailable", { cause: "timeout", traceId: "t-9" }),
    );
    renderInSession(
      <AppShell words={words}>
        <p>{"Page"}</p>
      </AppShell>,
      { service: fake.service, scope: { workspaceId: NORTH.id } },
    );
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load your workspaces");
    expect(alert).toHaveTextContent("The request timed out. Nothing was lost.");
    expect(alert).toHaveTextContent("Reference t-9");
    expect(screen.queryByText("Page")).toBeNull();
    fake.service.signOut.mockRejectedValue(appError("unavailable"));
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(
      await screen.findByText("Couldn't sign you out. Try again."),
    ).toBeInTheDocument();
    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Retry" }));
    });
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
  });
});
// Unit tests of the frame: landmarks, skip link, current item, counts and their failure, the bell, the live region, loading and error.
