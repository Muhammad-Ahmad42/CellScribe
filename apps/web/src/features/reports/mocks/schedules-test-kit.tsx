import { screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import {
  holdReferenceMorning,
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { SchedulesPage } from "../components/schedules-page";
import { schedulesWords } from "../lib/schedules-words";
import { resetMockSchedules } from "./schedules-mock-state";

export const words = schedulesWords({
  settings: { schedules: readMessages("settings/schedules") },
  reports: readMessages("reports"),
});

const ADMIN: Partial<MockControls> = {
  rolePreset: "workspace_admin",
  release: "mvp",
};

export function renderJ12(search = "") {
  renderInPage(
    <UnsavedContext value={createUnsavedStore()}>
      <NuqsTestingAdapter searchParams={search}>
        <SchedulesPage
          workspaceId={WS}
          words={words}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
}

export const card = (name: string | RegExp) =>
  screen.findByRole("article", { name });

export function setJ12Controls(controls: Partial<MockControls>) {
  setMockControls({ ...DEFAULT_CONTROLS, ...ADMIN, ...controls });
}

export function withJ12Controls() {
  beforeEach(() => {
    holdReferenceMorning();
    setJ12Controls({});
    resetMockSchedules();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    vi.useRealTimers();
    setMockControls(DEFAULT_CONTROLS);
  });
}
// Test kit for J12: its real words, the page with the guard and the toaster, a workspace admin on the MVP at the reference morning.
