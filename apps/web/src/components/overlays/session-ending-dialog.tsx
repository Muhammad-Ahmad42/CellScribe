"use client";

import { AnimatePresence, m } from "motion/react";
import { Dialog as RadixDialog } from "radix-ui";
import { useRef } from "react";

import { SessionEnding } from "@/components/feedback/session-ending";
import { useMotionPreset } from "@/lib/motion/use-motion-preset";

import type { SessionEndingWords } from "./session-ending-words";
import { useSessionEndRedirect } from "./use-session-end-redirect";
import { useSessionEnding } from "./use-session-ending";

export type SessionEndingHostProps = { words: SessionEndingWords };

const keepOpen = (event: Event) => event.preventDefault();

export function SessionEndingHost({ words }: SessionEndingHostProps) {
  useSessionEndRedirect();
  const ending = useSessionEnding(words);
  const preset = useMotionPreset("dialog");
  const before = useRef<Element | null>(null);
  return (
    <>
      <RadixDialog.Root open={ending.open}>
        <RadixDialog.Portal forceMount>
          <AnimatePresence>
            {ending.open ? (
              <div
                key="session-ending"
                data-glass-overlay="modal"
                className="fixed inset-0 z-(--z-dialog) grid place-items-center p-dialog-viewport"
              >
                <RadixDialog.Content
                  asChild
                  forceMount
                  role={undefined}
                  onOpenAutoFocus={(event) => {
                    before.current = document.activeElement;
                    event.preventDefault();
                  }}
                  onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    const back = before.current;
                    const main = document.getElementById("main");
                    if (back instanceof HTMLElement && back.isConnected) {
                      back.focus();
                    } else main?.focus();
                  }}
                  onEscapeKeyDown={keepOpen}
                  onPointerDownOutside={keepOpen}
                  onInteractOutside={keepOpen}
                >
                  <m.div
                    {...preset}
                    className="w-full max-w-session-bar outline-none"
                  >
                    <SessionEnding
                      aria-modal="true"
                      title={ending.title}
                      description={ending.line}
                      signOutLabel={words.signOut}
                      stayLabel={ending.stayLabel}
                      onSignOut={ending.signOut}
                      onStay={ending.stay}
                      renewing={ending.renewing}
                      errorLine={ending.errorLine}
                      statusMessage={ending.statusMessage}
                    />
                  </m.div>
                </RadixDialog.Content>
              </div>
            ) : null}
          </AnimatePresence>
        </RadixDialog.Portal>
      </RadixDialog.Root>
      <span role="status" className="sr-only">
        {ending.announce}
      </span>
    </>
  );
}
// O14 at the root: SessionEnding in a modal Radix Dialog with no scrim, focus trapped, from the warning to Stay signed in, Sign out or A6.
