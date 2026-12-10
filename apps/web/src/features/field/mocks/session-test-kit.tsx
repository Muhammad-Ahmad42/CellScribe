import { readFileSync } from "node:fs";
import { join } from "node:path";

import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { doubles } from "@/components/data-viz/map-double";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import {
  holdReferenceMorning,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

import { FieldSessionPage } from "../components/field-session-page";
import { sessionWords } from "../lib/session-words";
import { AFTER_0174_ID } from "./field-sessions.fixtures";
import { SESSION_IDS } from "./visits.fixtures";

export { AFTER_0174_ID, SESSION_IDS, WS };

export const WAIT = { timeout: 4000 };

export function testSessionWords() {
  const file = join(process.cwd(), "messages", "en", "field", "session.json");
  return sessionWords({ session: JSON.parse(readFileSync(file, "utf8")) });
}

export function openSession(
  sessionId: string,
  search = "",
  onUrlUpdate?: (update: { queryString: string }) => void,
) {
  return renderInPage(
    <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
      <FieldSessionPage
        workspaceId={WS}
        sessionId={sessionId}
        words={testSessionWords()}
        access={testAccessWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function withSessionControls(rolePreset = "engineer") {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset });
    holdReferenceMorning();
    doubles.maps.length = 0;
    doubles.noWebgl = false;
    doubles.reduced = false;
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
}
// Test kit for K14: its words from the message file, the page in the frame's providers, an Engineer, and the map double reset.
