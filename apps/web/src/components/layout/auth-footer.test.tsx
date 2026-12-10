import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type PublicSettings, PublicSettingsProvider } from "@/lib/session";
import {
  publicSettingsMvp,
  publicSettingsNoSupport,
} from "@/lib/session/mocks/public-settings.fixtures";

import { AuthFooter } from "./auth-footer";

const words = {
  invitationOnly: "Invitation only: ask your workspace admin for access",
  serviceStatus: "Service status",
  privacy: "Privacy",
};

function renderFooter(settings: PublicSettings) {
  render(
    <PublicSettingsProvider
      service={{ getPublicSettings: async () => settings }}
    >
      <footer>
        <AuthFooter words={words} />
      </footer>
    </PublicSettingsProvider>,
  );
}

describe("AuthFooter (A1 §4, A9 §4)", () => {
  it("A9 shows A1's line and both links from the public settings, in the same tab", async () => {
    renderFooter(publicSettingsMvp);
    expect(screen.getByText(words.invitationOnly)).toBeInTheDocument();
    const status = await screen.findByRole("link", { name: "Service status" });
    expect(status).toHaveAttribute("href", publicSettingsMvp.statusUrl);
    expect(status).not.toHaveAttribute("target");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      publicSettingsMvp.privacyUrl,
    );
  });

  it("A9 hides a link whose address is not set (A1-Q1)", async () => {
    renderFooter(publicSettingsNoSupport);
    await screen.findByRole("link", { name: "Privacy" });
    expect(screen.queryByRole("link", { name: "Service status" })).toBeNull();
  });

  it("A9 shows the line alone while the settings load", async () => {
    renderFooter(publicSettingsMvp);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    await waitFor(() => expect(screen.getAllByRole("link")).toHaveLength(2));
  });
});
// Tests A1's footer items: the line, the two links from the public settings in the same tab, and a link hidden when not set.
