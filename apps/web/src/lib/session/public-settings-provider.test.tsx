import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NO_PUBLIC_SETTINGS } from "./public-settings";
import { usePublicSettings } from "./public-settings-context";
import { PublicSettingsProvider } from "./public-settings-provider";
import { publicSettingsMvp } from "./mocks/public-settings.fixtures";

function Reader() {
  const { supportUrl, statusUrl } = usePublicSettings();
  return <p>{`${supportUrl ?? "none"} | ${statusUrl ?? "none"}`}</p>;
}

describe("PublicSettingsProvider (06 Q24)", () => {
  it("O4 loads the settings once and hands them to the hook", async () => {
    const getPublicSettings = vi.fn(async () => publicSettingsMvp);
    render(
      <PublicSettingsProvider service={{ getPublicSettings }}>
        <Reader />
      </PublicSettingsProvider>,
    );
    expect(
      await screen.findByText(
        `${publicSettingsMvp.supportUrl} | ${publicSettingsMvp.statusUrl}`,
      ),
    ).toBeInTheDocument();
    expect(getPublicSettings).toHaveBeenCalledTimes(1);
  });

  it("O4 shows no address while loading or after a failure", async () => {
    const getPublicSettings = vi.fn(() => Promise.reject(new Error("down")));
    render(
      <PublicSettingsProvider service={{ getPublicSettings }}>
        <Reader />
      </PublicSettingsProvider>,
    );
    await waitFor(() => expect(getPublicSettings).toHaveBeenCalled());
    expect(screen.getByText("none | none")).toBeInTheDocument();
    expect(NO_PUBLIC_SETTINGS.supportUrl).toBeNull();
  });

  it("O4 asks for a provider above the hook", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Reader />)).toThrow(/PublicSettingsProvider/);
  });
});
// Tests the public settings provider: one load handed to the hook, no address while loading or failed, and the missing-provider error.
