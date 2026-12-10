import { screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { NotificationPreferencesPage } from "../components/notification-preferences-page";
import { notificationPreferencesWords } from "../lib/notification-preferences-words";
import { resetMockPreferences } from "./notification-preferences-mock-state";

export const words = notificationPreferencesWords(
  readMessages("settings/notification-preferences"),
);

export function renderJ2(search = "") {
  const unsaved = createUnsavedStore();
  const onUrlUpdate = vi.fn();
  renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={search}
        onUrlUpdate={onUrlUpdate}
      >
        <NotificationPreferencesPage words={words} access={testAccessWords()} />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { unsaved, onUrlUpdate };
}

export const switchOf = (event: string) =>
  screen.findByRole("switch", { name: `${event}, email` });

export function withControls() {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetMockPreferences();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => setMockControls(DEFAULT_CONTROLS));
}
// Test kit for J2: its real words, the page on a session with the address and the guard's store, and the mock controls reset.
