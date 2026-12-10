import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { createResourceStore, StoreRegistryProvider } from "@/lib/store";

import {
  ForgetReads,
  ReadVisitProvider,
  type ReadSource,
  useRead,
} from "./index";

function sourceOver(
  read: () => Promise<string>,
  key = "test.read",
): ReadSource<string> {
  return {
    key,
    events: ["reset"],
    create: () =>
      createResourceStore<string>(async () => ({ data: await read() })),
  };
}

function Part({ source, id }: { source: ReadSource<string>; id: string }) {
  const { resource } = useRead(source);
  return (
    <p data-testid={id}>
      {resource.status} {resource.data}
    </p>
  );
}

function Visit({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <StoreRegistryProvider scope="ws">
      {shown ? <ReadVisitProvider>{children}</ReadVisitProvider> : null}
    </StoreRegistryProvider>
  );
}

describe("useRead", () => {
  it("reads a store once for every part of one visit, the late ones included", async () => {
    const read = vi.fn(async () => "first");
    const source = sourceOver(read);
    const page = (late: boolean) => (
      <Visit shown>
        <Part source={source} id="a" />
        <Part source={source} id="b" />
        {late ? <Part source={source} id="c" /> : null}
      </Visit>
    );
    const { rerender } = render(page(false));
    await waitFor(() =>
      expect(screen.getByTestId("b")).toHaveTextContent("ready first"),
    );
    rerender(page(true));
    await waitFor(() =>
      expect(screen.getByTestId("c")).toHaveTextContent("ready first"),
    );
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("refetches held data in place on the next visit, so a change made elsewhere shows", async () => {
    const read = vi.fn<() => Promise<string>>();
    read.mockResolvedValueOnce("before").mockResolvedValue("after");
    const source = sourceOver(read);
    const page = (shown: boolean) => (
      <Visit shown={shown}>
        <Part source={source} id="a" />
        <Part source={source} id="b" />
      </Visit>
    );
    const { rerender } = render(page(true));
    await screen.findByText("ready before", { selector: "[data-testid=a]" });
    rerender(page(false));
    rerender(page(true));
    expect(screen.getByTestId("a")).toHaveTextContent("ready before");
    await waitFor(() =>
      expect(screen.getByTestId("a")).toHaveTextContent("ready after"),
    );
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("refetches mounted parts in place on a new stage, never what the page around them reads", async () => {
    const parts = vi.fn<() => Promise<string>>();
    parts.mockResolvedValueOnce("done").mockResolvedValue("superseded");
    const around = vi.fn(async () => "run");
    const [run, part] = [sourceOver(around, "run"), sourceOver(parts)];
    const page = (stage: string | null) => (
      <Visit shown>
        <Part source={run} id="around" />
        <ReadVisitProvider stage={stage}>
          <Part source={run} id="inside" />
          <Part source={part} id="a" />
        </ReadVisitProvider>
      </Visit>
    );
    const { rerender } = render(page(null));
    await screen.findByText("ready done");
    rerender(page("done"));
    expect(parts).toHaveBeenCalledTimes(1);
    rerender(page("superseded"));
    expect(screen.getByTestId("a")).toHaveTextContent("ready done");
    await screen.findByText("ready superseded");
    expect(parts).toHaveBeenCalledTimes(2);
    expect(around).toHaveBeenCalledTimes(1);
  });

  it("loads hidden parts anew, never showing what they read before", async () => {
    const parts = vi.fn<() => Promise<string>>();
    parts.mockResolvedValueOnce("none").mockResolvedValue("31 issues");
    const part = sourceOver(parts);
    const page = (stage: string | null) => (
      <Visit shown>
        <ReadVisitProvider stage={stage}>
          {stage === "running" ? (
            <ForgetReads />
          ) : (
            <Part source={part} id="a" />
          )}
        </ReadVisitProvider>
      </Visit>
    );
    const { rerender } = render(page(null));
    await screen.findByText("ready none");
    rerender(page("running"));
    expect(screen.queryByTestId("a")).toBeNull();
    rerender(page("done"));
    expect(screen.getByTestId("a")).toHaveTextContent("loading");
    await screen.findByText("ready 31 issues");
    rerender(page("running"));
    rerender(page("done"));
    expect(screen.getByTestId("a")).toHaveTextContent("loading");
  });

  it("tries again on the next visit after a failed first load", async () => {
    const read = vi.fn<() => Promise<string>>();
    read
      .mockRejectedValueOnce(appError("unavailable"))
      .mockResolvedValue("back");
    const source = sourceOver(read);
    const page = (shown: boolean) => (
      <Visit shown={shown}>
        <Part source={source} id="a" />
      </Visit>
    );
    const { rerender } = render(page(true));
    await waitFor(() =>
      expect(screen.getByTestId("a")).toHaveTextContent("error"),
    );
    rerender(page(false));
    rerender(page(true));
    await waitFor(() =>
      expect(screen.getByTestId("a")).toHaveTextContent("ready back"),
    );
  });
});
// Tests useRead: one read per visit, a refetch in place on the next visit or stage, hidden parts loaded anew, a new try after a failure.
