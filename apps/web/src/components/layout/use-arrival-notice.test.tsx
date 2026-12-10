import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider, useToasts } from "@/lib/toasts";

import { useArrivalNotice } from "./use-arrival-notice";

const route = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(route.search),
}));

const WORDS = {
  joined: "You joined {workspace}",
  passwordSaved: "New password saved",
};

function Page({ ready = true }: { ready?: boolean }) {
  useArrivalNotice(WORDS, ready, "North region");
  return null;
}

function Shown() {
  const toasts = useToasts();
  return <p>{JSON.stringify(toasts)}</p>;
}

const show = (ready?: boolean) =>
  render(
    <ToastProvider>
      <Page ready={ready} />
      <Shown />
    </ToastProvider>,
  );

beforeEach(() => {
  route.search = "";
});

describe("the toast a person arrives with (A2 §8, A5 §8)", () => {
  it("A2 names the workspace joined, once", () => {
    route.search = "notice=joined";
    const { container, rerender } = show();
    rerender(
      <ToastProvider>
        <Page />
        <Shown />
      </ToastProvider>,
    );
    expect(
      container.textContent?.match(/You joined North region/g),
    ).toHaveLength(1);
  });

  it("A5 says the password was saved, once the start page is known", () => {
    route.search = "notice=passwordSaved";
    const { container, rerender } = show(false);
    expect(container).not.toHaveTextContent("New password saved");
    rerender(
      <ToastProvider>
        <Page />
        <Shown />
      </ToastProvider>,
    );
    expect(container).toHaveTextContent("New password saved");
  });

  it("shows nothing for any other text in the address", () => {
    route.search = "notice=Call%20this%20number";
    show();
    expect(screen.queryByText(/Call/)).toBeNull();
  });
});
// Unit tests of the arrival notice: a fixed word becomes one toast, nothing else in the address does.
