import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { Toaster } from "@/components/feedback/toaster";
import { renderOverlay } from "@/components/overlays/overlay-test-kit";
import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import {
  type FakeSession,
  fakeSession,
} from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { type IssueWords, issueWordsSchema } from "../lib/issue-words";
import {
  episodesSchema,
  type EpisodesWords,
  runIssuesSchema,
  type RunIssuesWords,
  runNotesSchema,
  type RunNotesWords,
  sharedSchema,
  statesSchema,
  topIssuesSchema,
  type TopIssuesWords,
} from "../lib/worklist-words";
import { resetMockWorklist } from "./mock-note-memory";

const json = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(join(process.cwd(), `messages/en/${name}.json`), "utf8"),
  );

const worklist = json("worklist");
const states = statesSchema.parse(json("states"));
const shared = sharedSchema.parse(worklist.shared);

export const testIssueWords: IssueWords = {
  own: issueWordsSchema.parse(worklist.issue),
  shared,
  states,
};

export const testRunIssuesWords: RunIssuesWords = {
  own: runIssuesSchema.parse(worklist.runIssues),
  shared,
  states,
};

export const testRunNotesWords: RunNotesWords = {
  own: runNotesSchema.parse(worklist.runNotes),
  shared,
  states,
};

export const testEpisodesWords: EpisodesWords = {
  own: episodesSchema.parse(worklist.episodes),
  shared,
  states,
};

export const testTopIssuesWords: TopIssuesWords = {
  own: topIssuesSchema.parse(worklist.topIssues),
  shared,
  states,
};

export const WS = NORTH.id;
export const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
export const ISSUE = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
export const NOTE = "019a8c41-7b22-7c33-8d44-9e55af66b701";

export function setWorklistControls(next: Partial<MockControls> = {}) {
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: WS, ...next });
  resetMockWorklist();
  startClockAt(Date.parse(clockFixtures.referenceMorning));
}

export interface RenderOptions {
  preset?: MockControls["rolePreset"];
  release?: MockControls["release"];
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
}

export function renderWorklist(
  ui: ReactElement,
  options: RenderOptions = {},
): FakeSession {
  const preset = options.preset ?? "manager";
  const release = options.release ?? "v1";
  const me = buildMe({ preset, workspaceId: WS, release });
  const fake = fakeSession(me);
  const page = (
    <NuqsTestingAdapter
      hasMemory
      searchParams={options.search ?? ""}
      onUrlUpdate={options.onUrlUpdate}
    >
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={WS}>
            <SessionScopeProvider scope={{ workspaceId: WS }}>
              <EventsProvider workspaceId={WS}>{ui}</EventsProvider>
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>
  );
  renderOverlay(page);
  return fake;
}
// Test kit for the worklist: its real words, the mock controls at the reference morning, and the providers a workspace page has.
