import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { dropAllDrafts } from "@/lib/drafts";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { BrandingPage } from "../components/branding-page";
import { brandingWords } from "../lib/branding-words";
import { BRANDING_SOURCE, resetMockBranding } from "./branding-mock-state";

export const testBrandingWords = () =>
  brandingWords({ branding: readMessages("settings/branding") });

export const LOGO_SIZES: Readonly<Record<string, [number, number]>> = {
  "logo-wide.png": [400, 80],
  "logo-small.png": [60, 30],
  "logo-huge.png": [2400, 600],
};

export function logoFile(name: string, type: string, bytes = 2048): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: bytes });
  return file;
}

let made = 0;

export function stubObjectUrls() {
  const revoke = vi.fn();
  Object.assign(URL, {
    createObjectURL: vi.fn((file: File) => `blob:test/${++made}-${file.name}`),
    revokeObjectURL: revoke,
  });
  return revoke;
}

export function renderBranding() {
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter hasMemory>
        <BrandingPage
          workspaceId={WS}
          words={testBrandingWords()}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function withBranding(controls: Partial<MockControls> = {}) {
  setMockControls({ rolePreset: "workspace_admin", ...controls });
}

export function withBrandingVariant(variant: string) {
  withBranding({ variants: { [BRANDING_SOURCE]: variant } });
}

export function resetBranding() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockBranding();
  dropAllDrafts();
}
// Test kit for J20: its words, files with their pixel sizes, blob: URLs stubbed, the page with a toaster and guard, and the reset.
