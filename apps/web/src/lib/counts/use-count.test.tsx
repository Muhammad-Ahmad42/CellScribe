import { render, screen } from "@testing-library/react";
import { act, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { StoreRegistryProvider } from "@/lib/store";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";

import { createCountStore } from "./create-count-store";
import { type CountSource, useCount } from "./use-count";

const UUID = "11111111-1111-4111-8111-111111111111";

function setup() {
  const read = vi.fn().mockResolvedValue({ count: 3 });
  const source: CountSource = {
    key: "test.count",
    events: ["reset"],
    create: (workspaceId) => createCountStore(() => read(workspaceId)),
  };
  function Probe() {
    return <p>{useCount(source, true).kind}</p>;
  }
  return { read, Probe };
}

function frame(children: ReactNode, scope?: { workspaceId: string }) {
  const inner = scope ? (
    <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
  ) : (
    children
  );
  return render(
    <SessionProvider>
      <StoreRegistryProvider scope="registry-scope">
        {inner}
      </StoreRegistryProvider>
    </SessionProvider>,
  );
}

describe("useCount's workspace ID", () => {
  it("fetches with the session scope's ID", async () => {
    const { read, Probe } = setup();
    frame(<Probe />, { workspaceId: UUID });
    expect(await screen.findByText("some")).toBeInTheDocument();
    expect(read).toHaveBeenCalledWith(UUID);
  });

  it("fetches nothing and is not loaded with no session scope", async () => {
    const { read, Probe } = setup();
    frame(<Probe />);
    await act(async () => undefined);
    expect(screen.getByText("error")).toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });

  it("fetches nothing and is not loaded when the ID is not a UUID", async () => {
    const { read, Probe } = setup();
    frame(<Probe />, { workspaceId: "north" });
    await act(async () => undefined);
    expect(screen.getByText("error")).toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });
});
// Tests that a count takes its workspace ID only from the session scope, and fetches nothing without a valid one.
