import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import type { NavId } from "@/config/navigation";
import { appError } from "@/lib/errors";
import { type Me, SessionProvider, type SessionService } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { deferred, fakeSession } from "@/lib/session/mocks/session-test-kit";

import { RouteGate } from "./route-gate";
import { StubHeader } from "./stub-header";

const route = vi.hoisted(() => ({
  params: {} as Record<string, string>,
  pathname: "/",
}));

vi.mock("next/navigation", () => ({
  useParams: () => route.params,
  usePathname: () => route.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const words = testAccessWords();
const PAGE = "Stub body";

function gate(
  id: NavId,
  me: Me = meFixtures.managerV1,
  getMe?: SessionService["getMe"],
) {
  const fake = fakeSession(me);
  if (getMe) fake.service.getMe.mockImplementation(getMe);
  return render(
    <SessionProvider service={fake.service}>
      <RouteGate id={id} page="Approvals" words={words}>
        <p>{PAGE}</p>
      </RouteGate>
    </SessionProvider>,
  );
}

beforeEach(() => {
  route.params = { workspaceId: NORTH.id };
  route.pathname = `/w/${NORTH.id}/approvals`;
});

describe("C1 route guard renders A8 or A9 in place (C1 AC19, 06 §3.3)", () => {
  it("shows the page once the session allows its entry", async () => {
    gate("approvals.queue");
    expect(await screen.findByText(PAGE)).toBeVisible();
  });

  it("A8 shows in place for a route the capabilities do not allow", async () => {
    gate(
      "approvals.queue",
      buildMe({
        preset: "field_engineer",
        workspaceId: NORTH.id,
        release: "v1",
      }),
    );
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
    expect(
      screen.getByText("You don't have access to Approvals in North region."),
    ).toBeVisible();
    expect(screen.queryByText(PAGE)).toBeNull();
  });

  it("A9 shows for a route whose flag is off", async () => {
    gate("worklist.issues", meFixtures.mvpRelease);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  it("A9 shows for a workspace that is not a membership, never A8", async () => {
    route.params = { workspaceId: "ws-unknown" };
    gate("approvals.queue");
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText("You can't open this page")).toBeNull();
  });

  it("checks nothing for a public page", () => {
    route.params = {};
    gate(
      "auth.signIn",
      meFixtures.managerV1,
      () => new Promise<never>(() => undefined),
    );
    expect(screen.getByText(PAGE)).toBeVisible();
  });

  it("shows the busy skeleton while /v1/me loads, then the error with Retry when it fails", async () => {
    const pending = deferred<never>();
    gate("approvals.queue", meFixtures.managerV1, () => pending.promise);
    expect(
      screen.getByRole("status", { name: "Checking your access" }),
    ).toHaveAttribute("aria-busy", "true");
    pending.reject(
      appError("unavailable", { cause: "timeout", traceId: "t-1" }),
    );
    expect(await screen.findByText("Couldn't check your access")).toBeVisible();
    expect(
      screen.getByText("The request timed out. Nothing was lost."),
    ).toBeVisible();
    expect(screen.getByText("Reference t-1")).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

describe("C1 stub header crumbs (06 §3.2)", () => {
  it("draws F5's crumbs Email agent › Approvals › its title, linked by hrefFor", async () => {
    const fake = fakeSession(meFixtures.managerV1);
    render(
      <SessionProvider service={fake.service}>
        <StubHeader
          id="emailAgent.reply"
          title="Reply review"
          crumbs={["Email agent", "Approvals"]}
          crumbsLabel="Breadcrumb"
        />
      </SessionProvider>,
    );
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      await screen.findByRole("link", { name: "Email agent" }),
    ).toHaveAttribute("href", `/w/${NORTH.id}/email-agent`);
    expect(screen.getByRole("link", { name: "Approvals" })).toHaveAttribute(
      "href",
      `/w/${NORTH.id}/approvals`,
    );
    expect(trail.querySelector("[aria-current='page']")).toHaveTextContent(
      "Reply review",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Reply review" }),
    ).toBeVisible();
  });
});
// Tests the route guard against meFixtures (page, A8, A9, loading, error) and a stub's crumbs.
