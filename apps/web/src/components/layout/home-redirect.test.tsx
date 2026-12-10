import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type Me, SessionProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { HomeRedirect } from "./home-redirect";

const route = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: NORTH.id }),
  useRouter: () => ({ push: vi.fn(), replace: route.replace }),
}));

const HOME = `/w/${NORTH.id}`;
const FIELD = `${HOME}/field-visits`;

function fieldEngineer(start_route: string): Me {
  const me = buildMe({
    preset: "field_engineer",
    workspaceId: NORTH.id,
    release: "v1",
  });
  return {
    ...me,
    workspaces: me.workspaces.map((each) =>
      each.id === NORTH.id ? { ...each, start_route } : each,
    ),
  };
}

function home(me: Me) {
  return render(
    <SessionProvider service={fakeSession(me).service}>
      <HomeRedirect label="Opening your workspace">
        <p>{"Home or A8"}</p>
      </HomeRedirect>
    </SessionProvider>,
  );
}

beforeEach(() => route.replace.mockClear());

describe("C1 the workspace's Home when it is denied (06 §3.3)", () => {
  it("opens a field engineer's start route in place of Home", async () => {
    home(fieldEngineer(FIELD));
    await waitFor(() => expect(route.replace).toHaveBeenCalledWith(FIELD));
    expect(
      screen.getByRole("status", { name: "Opening your workspace" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Home or A8")).toBeNull();
  });

  it("leaves A8 in place when the start route is Home itself", async () => {
    home(fieldEngineer(`${HOME}/`));
    expect(await screen.findByText("Home or A8")).toBeVisible();
    expect(route.replace).not.toHaveBeenCalled();
  });

  it("shows Home to anyone who may open it", async () => {
    home(meFixtures.managerV1);
    expect(await screen.findByText("Home or A8")).toBeVisible();
    expect(route.replace).not.toHaveBeenCalled();
  });
});
// Tests the workspace's Home: a field engineer's start route replaces it, A8 stays when the start is Home, and Home shows when allowed.
