import { readFileSync } from "node:fs";
import { join } from "node:path";

import { render } from "@testing-library/react";
import { domMax, LazyMotion, MotionGlobalConfig } from "motion/react";
import { createTranslator } from "next-intl";
import type { ReactElement, ReactNode } from "react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import "@/components/overlays/overlay-test-kit";
import { TooltipProvider } from "@/components/overlays/tooltip-provider";
import { navEntry, SETTINGS_ORDER } from "@/config/navigation";
import {
  type SessionScope,
  SessionProvider,
  SessionScopeProvider,
  type SessionService,
} from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import {
  type FrameWords,
  frameMessagesSchema,
  pluralWords,
} from "./frame-words";

MotionGlobalConfig.skipAnimations = true;

type Translate = (key: string, values?: Record<string, number>) => string;

function readShell(): Record<string, unknown> {
  const file = join(process.cwd(), "messages", "en", "shell.json");
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
}

export function testFrameWords(): FrameWords {
  const shell = readShell();
  const raw = frameMessagesSchema.parse(shell);
  const t = createTranslator({
    locale: "en",
    messages: shell,
  }) as unknown as Translate;
  const say = (key: string) => (count: number) => t(key, { count });
  const pages = SETTINGS_ORDER.map((id) => [id, t(navEntry(id).title)]);
  return {
    ...raw.frame,
    locale: "en",
    areas: raw.titles.areas,
    groups: raw.titles.settings,
    pages: Object.fromEntries(pages),
    counts: raw.counts,
    announce: {
      approvals: pluralWords(say("counts.approvals.announce"), "en"),
      unread: pluralWords(say("counts.notifications.announce"), "en"),
    },
    access: testAccessWords(),
  };
}

type HarnessOptions = {
  service: SessionService;
  scope?: SessionScope;
};

export function renderInSession(ui: ReactElement, options: HarnessOptions) {
  const { service, scope } = options;
  function Harness({ children }: { children: ReactNode }) {
    const scoped = scope ? (
      <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>
    ) : (
      children
    );
    return (
      <LazyMotion features={domMax} strict>
        <SessionProvider service={service}>
          <StoreRegistryProvider scope="test">
            <ToastProvider>
              <TooltipProvider>{scoped}</TooltipProvider>
            </ToastProvider>
          </StoreRegistryProvider>
        </SessionProvider>
      </LazyMotion>
    );
  }
  return render(ui, { wrapper: Harness });
}
// Test kit for the frame: its words read from the message files as the server reader builds them, and a session harness.
