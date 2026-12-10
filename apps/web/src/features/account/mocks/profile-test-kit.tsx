import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { dropAllDrafts } from "@/lib/drafts";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";
import { useMe } from "@/lib/session";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { ProfilePage } from "../components/profile-page";
import { profileWords } from "../lib/profile-words";
import { initialsOf } from "../lib/user-menu-words";
import { ACCOUNT_SOURCE } from "./mock-credentials";
import { resetMockProfileState } from "./profile-mock-state";

export const testProfileWords = () =>
  profileWords({ profile: readMessages("settings/profile") });

function Avatar() {
  const me = useMe();
  return (
    <output data-testid="avatar">
      {initialsOf(me?.user.display_name ?? "")}
    </output>
  );
}

export function renderProfile(search = "") {
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter hasMemory searchParams={search}>
        <ProfilePage words={testProfileWords()} access={testAccessWords()} />
        <Avatar />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function withProfileVariant(variant: string) {
  setMockControls({ variants: { [ACCOUNT_SOURCE]: variant } });
}

export function resetProfile() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockProfileState();
  dropAllDrafts();
}
// Test kit for J1: its words from settings/profile.json, the page with an avatar probe, a toaster and a guard, and the reset.
