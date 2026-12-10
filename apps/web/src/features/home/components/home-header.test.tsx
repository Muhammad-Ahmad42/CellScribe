import { readFileSync } from "node:fs";
import { join } from "node:path";

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";

import { firstName, greetingOf, greetingPart } from "../lib/greeting";
import { homeWords } from "../lib/home-words";
import { HomeHeader } from "./home-header";
import { UploadFilesButton } from "./upload-files-button";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const words = homeWords(
  JSON.parse(
    readFileSync(join(process.cwd(), "messages/en/home.json"), "utf8"),
  ),
);

function inSession() {
  return render(
    <SessionProvider>
      <SessionScopeProvider scope={{ workspaceId: WS }}>
        <HomeHeader
          workspaceId={WS}
          words={words}
          line={null}
          actions={<UploadFilesButton workspaceId={WS} words={words} />}
        />
      </SessionScopeProvider>
    </SessionProvider>,
  );
}

describe("D1's header", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-18T05:40:00Z"));
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("D1 header greets and dates in the workspace zone: by the local hour", () => {
    expect(greetingPart(4)).toBe("evening");
    expect(greetingPart(5)).toBe("morning");
    expect(greetingPart(12)).toBe("afternoon");
    expect(greetingPart(18)).toBe("evening");
    expect(firstName("Muhammad Aziz")).toBe("Muhammad");
    const clock = {
      zone: "Asia/Riyadh",
      now: Date.parse("2026-11-18T09:30:00Z"),
    };
    expect(greetingOf("Muhammad Aziz", clock, words.greeting)).toBe(
      "Good afternoon, Muhammad",
    );
  });

  it("greets the reference Manager and shows Upload files disabled with its reason", async () => {
    inSession();
    await screen.findByRole("heading", {
      level: 1,
      name: "Good morning, Muhammad",
    });
    const upload = screen.getByRole("button", { name: "Upload files" });
    expect(upload).toHaveAttribute("aria-disabled", "true");
    await act(async () => {
      await preloadTooltip();
    });
    await userEvent.hover(screen.getByRole("button", { name: "Upload files" }));
    expect(
      await screen.findByRole("tooltip", {}, { timeout: 3000 }),
    ).toHaveTextContent("Your role in North region doesn't allow this.");
  });

  it("links Upload files to E3 for an engineer", async () => {
    setMockControls({ rolePreset: "engineer" });
    inSession();
    expect(
      await screen.findByRole("link", { name: "Upload files" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/uploads`);
  });
});
// Tests D1's header: the greeting by the workspace's hour and first name, and "Upload files" by the person's capability.
