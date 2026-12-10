import { act, screen } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it } from "vitest";

import { renderOverlay } from "@/components/overlays/overlay-test-kit";
import { ToastProvider, useToast } from "@/lib/toasts";

import { ToasterHost } from "./toaster-host";

const held = {} as { api: ReturnType<typeof useToast> };

function Probe() {
  const toast = useToast();
  useEffect(() => {
    held.api = toast;
  }, [toast]);
  return null;
}

describe("ToasterHost (P147)", () => {
  it("draws no toast region until the first toast, then the toast", async () => {
    renderOverlay(
      <ToastProvider>
        <Probe />
        <ToasterHost label="Message" regionLabel="Messages ({hotkey})" />
      </ToastProvider>,
    );
    expect(screen.queryByRole("region")).toBeNull();
    act(() => held.api.show({ tone: "status", message: "Report sent" }));
    expect(
      await screen.findByText("Report sent", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });
});
// Unit test of the toaster host: nothing on the page until a toast exists, then the Toaster with that toast.
