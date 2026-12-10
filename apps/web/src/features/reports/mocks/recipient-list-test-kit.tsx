import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { rejectWordsSchema } from "@/lib/approvals";
import { dropAllDrafts } from "@/lib/drafts";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { RecipientListsPage } from "../components/recipient-lists-page";
import { recipientListWords } from "../lib/recipient-list-words";
import { resetMockLists } from "./recipient-list-mock-state";
import { resetMockListWrites } from "./recipient-list-mock-writes";

export const testListWords = () =>
  recipientListWords({
    "recipient-lists": readMessages("settings/recipient-lists"),
  });

const rejectWords = () => rejectWordsSchema.parse(readMessages("reject"));

export function renderLists(search = "", role = "workspace_admin") {
  setMockControls({ rolePreset: role });
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter hasMemory searchParams={search}>
        <RecipientListsPage
          workspaceId="019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10"
          words={testListWords()}
          reject={rejectWords()}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function withListVariant(variant: string) {
  setMockControls({ variants: { reports: variant } });
}

export function resetLists() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockLists();
  resetMockListWrites();
  dropAllDrafts();
}
// Test kit for J11: its words, the page with a toaster, a guard and the address, as a workspace admin by default, and the reset.
