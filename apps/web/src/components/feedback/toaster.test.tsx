import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderOverlay } from "@/components/overlays/overlay-test-kit";
import { ToastProvider, useToast } from "@/lib/toasts";

import { Toaster } from "./toaster";

const held = {} as { api: ReturnType<typeof useToast> };

function Probe() {
  const toast = useToast();
  useEffect(() => {
    held.api = toast;
  }, [toast]);
  return null;
}

function mount() {
  renderOverlay(
    <ToastProvider>
      <Probe />
      <Toaster label="Notification" regionLabel="Notifications ({hotkey})" />
    </ToastProvider>,
  );
}

describe("Toaster", () => {
  it("shows a success as a status", async () => {
    mount();
    act(
      () =>
        void held.api.show({ tone: "status", message: "Approved and sent" }),
    );
    const toast = await screen.findByRole("status");
    expect(toast).toHaveTextContent("Approved and sent");
  });

  it("raises a failure as an alert and runs its action", async () => {
    const onAct = vi.fn();
    mount();
    act(
      () =>
        void held.api.show({
          tone: "alert",
          message: "Couldn't send",
          action: { label: "Retry", onAct },
        }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't send");
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(onAct).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("removes a dismissed toast from the store list", async () => {
    mount();
    let id = "";
    act(() => {
      id = held.api.show({ tone: "status", message: "Saved" });
    });
    await screen.findByText("Saved");
    act(() => held.api.dismiss(id));
    await waitFor(() => expect(screen.queryByText("Saved")).toBeNull());
  });

  it("keeps three at most", async () => {
    mount();
    act(() => {
      for (const n of [1, 2, 3, 4]) {
        held.api.show({ tone: "status", message: `Note ${n}` });
      }
    });
    await screen.findByText("Note 4");
    expect(screen.queryByText("Note 1")).toBeNull();
    for (const n of [2, 3, 4]) {
      expect(screen.getByText(`Note ${n}`)).toBeInTheDocument();
    }
  });
});
// Tests for the Toaster: status and alert roles, the action, dismissal and the limit of three.
