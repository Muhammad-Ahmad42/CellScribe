import { readFileSync } from "node:fs";
import { join } from "node:path";

import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { clearReportedErrors, reportedErrors } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent } from "@/lib/realtime/mocks";
import { SessionProvider } from "@/lib/session";
import { ToastProvider, useToasts } from "@/lib/toasts";

import { causeLine, referenceLine } from "./cause-line";
import { DataLayerView } from "./data-layer-view";
import { readDataPageWords } from "./data-words";

const read = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), `messages/en/${name}.json`), "utf8"),
  );

const words = readDataPageWords({
  dev: read("dev"),
  shell: read("shell"),
  states: read("states"),
});

function ToastCount() {
  return <output aria-label="toasts">{useToasts().length}</output>;
}

function renderPage() {
  return render(
    <SessionProvider>
      <ToastProvider>
        <DataLayerView words={words} />
        <ToastCount />
      </ToastProvider>
    </SessionProvider>,
  );
}

beforeEach(() => setMockControls(DEFAULT_CONTROLS));
afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  clearReportedErrors();
});

describe("the development data page (batch 2.5)", () => {
  it("C1 shows the session, the person, the role's text and the counts", async () => {
    renderPage();
    expect(await screen.findByText("Muhammad Aziz")).toBeInTheDocument();
    expect(screen.getByText("North region")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Approvals, 3 waiting for you" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Notifications, 2 unread" }),
    ).toBeInTheDocument();
  });

  it("C1 hides the approvals count and disables the decision without the capability", async () => {
    setMockControls({ rolePreset: "field_engineer" });
    renderPage();
    expect(
      await screen.findByText("Approvals are hidden for this role."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Approvals/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Approve the reply" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("C1 reads a count again when a mock approval request arrives", async () => {
    renderPage();
    await screen.findByRole("link", { name: "Approvals, 3 waiting for you" });
    const reads = () =>
      screen.getByText("Approvals count reads").nextElementSibling;
    expect(reads()).toHaveTextContent("1");
    act(() => emitMockEvent("approvalRequested"));
    await waitFor(() => expect(reads()).toHaveTextContent("2"));
  });

  it("shows a toast through the root toaster's store", async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole("button", { name: "Show a toast" }),
    );
    expect(screen.getByLabelText("toasts")).toHaveTextContent("1");
  });

  it("turns a part that breaks into its error state, reported once, and Retry renders it again", async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole("button", { name: "Break this part" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't show this part",
    );
    expect(reportedErrors()).toHaveLength(1);
    await act(() =>
      userEvent.click(screen.getByRole("button", { name: "Retry" })),
    );
    expect(screen.getByText("This part renders normally.")).toBeInTheDocument();
  });
});

describe("the data page's error lines (06 §9)", () => {
  it("names the cause, the rate limit's wait and the reference", () => {
    expect(causeLine(problemFixtures.timeout, words.states)).toBe(
      "The request timed out. Nothing was lost.",
    );
    expect(causeLine(problemFixtures.unavailable, words.states)).toBe(
      "The server ran into a problem. Nothing was lost.",
    );
    expect(causeLine(problemFixtures.rateLimited, words.states)).toBe(
      "Too many requests. Try again in 30 seconds.",
    );
    expect(referenceLine(problemFixtures.unavailable, words.states)).toBe(
      "Reference 4bf92f3577b34da6a3ce929d0e0e4736",
    );
    expect(
      referenceLine(problemFixtures.timeout, words.states),
    ).toBeUndefined();
  });
});
// Tests the data page's sample feature on the mock sources: session and counts, no permission, a toast, the boundary, the error lines.
